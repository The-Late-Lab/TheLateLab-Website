;(() => {
  'use strict'
  // Streaming mono input. The timestamp refers to the first sample in each block.
  function detector(rate, emit, { minRms = .003 } = {}) {
    const stride = Math.max(1, Math.round(rate / 12000)), fs = rate / stride
    const hop = Math.round(fs * .008), span = Math.round(fs * .016)
    const lo = Math.floor(fs / 1500), hi = Math.ceil(fs / 75)
    const buf = new Float32Array(span + hi + 1), diff = new Float32Array(hi + 2)
    let sum = 0, count = 0, pos = 0, power = 0, previous = 0, dc = 0
    let active, candidate, frames = 0, quiet, attack = -Infinity, lastPitch = -Infinity

    // YIN cumulative normalized difference with sub-sample refinement.
    function estimate() {
      let total = 0, best = 0
      for (let lag = 1; lag <= hi + 1; lag++) {
        let d = 0
        for (let j = 0; j < span; j++) {
          const delta = buf[j] - buf[j + lag]
          d += delta * delta
        }
        total += d
        diff[lag] = total ? lag * d / total : 1
        if (lag > lo && diff[lag - 1] < .16 && diff[lag] >= diff[lag - 1]) {
          best = lag - 1
          break
        }
      }
      if (!best) return
      const a = diff[best - 1], b = diff[best], c = diff[best + 1]
      const hz = fs / (best + (a - c) / (2 * (a + c - 2 * b) || 1))
      return { midi: Math.round(69 + 12 * Math.log2(hz / 440)), hz, confidence: 1 - b }
    }

    function release(time) {
      if (active) emit({ ...active, type: 'off', time })
      active = undefined
    }
    function analyze(t, rms) {
      if (rms >= minRms && rms > previous * 1.75 && (!active || t - active.time > .09)
          && t - attack > .055) attack = t - hop / fs
      previous = rms
      const p = rms >= minRms ? estimate() : undefined
      if (!p) {
        frames = 0
        quiet ??= t - hop / fs
        if (t - quiet >= .048) release(quiet)
        return
      }
      quiet = undefined
      if (candidate !== p.midi) frames = 0
      candidate = p.midi
      frames++
      const repeat = active && attack > active.time + .08 && t - attack < .08
      if (frames >= 2 && (!active || candidate !== active.midi || repeat)) {
        const time = t - attack < .08 ? attack : t - .032
        release(time)
        active = { ...p, time }
        emit({ ...active, type: 'on' })
      }
      if (t - lastPitch >= .032) {
        emit({ ...p, type: 'pitch', time: active?.time ?? t })
        lastPitch = t
      }
    }
    return (samples, time) => {
      for (let i = 0; i < samples.length; i++) {
        sum += samples[i]
        if (++count < stride) continue
        const x = sum / stride
        count = sum = 0
        dc += .009 * (x - dc)
        const v = x - dc
        buf[buf.length - hop + pos++] = v
        power += v * v
        if (pos === hop) {
          analyze(time + (i + 1) / rate, Math.sqrt(power / hop))
          buf.copyWithin(0, hop)
          pos = power = 0
        }
      }
    }
  }

  const worklet = `registerProcessor('note-mic', class extends AudioWorkletProcessor {
    constructor() {
      super()
      this.port.onmessage = () => { this.finished = true }
    }
    process(inputs) {
      if (this.finished) return false
      const samples = inputs[0][0]
      // Some engines start rendering before the source connects.
      if (samples || this.started) {
        this.started = true
        this.port.postMessage([samples || new Float32Array(128), currentFrame / sampleRate])
      }
      return true
    }
  })`
  const modules = new WeakMap()
  async function capture(ctx, consume, fail) {
    if (ctx.audioWorklet && globalThis.AudioWorkletNode) {
      try {
        if (!modules.has(ctx)) {
          const url = URL.createObjectURL(new Blob([worklet], {type:'text/javascript'}))
          modules.set(ctx, ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url)))
        }
        await modules.get(ctx)
        const node = new AudioWorkletNode(ctx, 'note-mic', {channelCount:1, channelCountMode:'explicit'})
        node.port.onmessage = e => consume(...e.data)
        node.onprocessorerror = () => fail(new Error('Microphone processor stopped'))
        return node
      } catch (e) {
        if (!ctx.createScriptProcessor) throw e
      }
    }
    const node = ctx.createScriptProcessor(512, 1, 1)
    let next
    node.onaudioprocess = e => {
      const input = e.inputBuffer
      const time = next ?? ctx.currentTime - input.duration
      next = time + input.duration
      consume(input.getChannelData(0).slice(), time)
    }
    return node
  }

  async function start(ctx, callback, options = {}) {
    let stream, source, node, stopped = false
    function stop() {
      if (stopped) return
      stopped = true
      ctx.removeEventListener?.('statechange', onState)
      for (const track of stream?.getTracks() || []) {
        track.onended = null
        track.stop()
      }
      source?.disconnect()
      if (node?.port) {
        node.port.onmessage = node.onprocessorerror = null
        node.port.postMessage('stop')
        node.port.close()
      } else if (node) node.onaudioprocess = null
      node?.disconnect()
    }
    function onState() {
      if (ctx.state === 'closed') fail(new Error('Audio context closed'))
    }
    function fail(err) {
      if (stopped) return
      stop()
      callback({type:'error', midi:0, hz:0, confidence:0, time:ctx.currentTime,
        message:err.message || String(err)})
    }
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone unavailable')
      await ctx.resume()
      const push = detector(ctx.sampleRate, callback, options)
      let nextFrame
      function deliver(samples, time) {
        push(samples, time)
        options.onSamples?.(samples, ctx.sampleRate, time)
      }
      node = await capture(ctx, (samples, time) => {
        if (stopped) return
        try {
          const frame = Math.round(time * ctx.sampleRate)
          // Fill short render dropouts with silence, never replay old microphone data.
          if (frame > nextFrame && frame - nextFrame <= ctx.sampleRate / 10) {
            deliver(new Float32Array(frame - nextFrame), nextFrame / ctx.sampleRate)
          }
          nextFrame = frame + samples.length
          if (!stopped) deliver(samples, time)
        } catch (err) { fail(err) }
      }, fail)
      stream = await navigator.mediaDevices.getUserMedia({audio:{
        channelCount:1, echoCancellation:false, noiseSuppression:false, autoGainControl:false
      }})
      ctx.addEventListener?.('statechange', onState)
      if (ctx.state === 'closed') throw new Error('Audio context closed')
      source = ctx.createMediaStreamSource(stream)
      for (const track of stream.getTracks()) track.onended = () => fail(new Error('Microphone disconnected'))
      source.connect(node)
      node.connect(ctx.destination) // Processor output is always silent.
      return stop
    } catch (err) {
      fail(err)
      throw err
    }
  }
  globalThis.NoteMic = {start, detector}
})()

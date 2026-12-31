import hashlib
import io
from contextlib import redirect_stdout
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from budget import measure, report, STOP
from publish import HOST, DEV, REVIEW, objects, publish


class Checks(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        # Fixture output includes Actions workflow commands. Capture it locally so
        # the deliberately changed example cannot annotate a real deployment.
        self.log = self.enterContext(redirect_stdout(io.StringIO()))
        self.site = Path(temp.name) / '_site'
        self.files = {}
        self.put('index.html', 'unchanged')

    def put(self, name, value, object_file=False):
        path = self.site / name
        path.parent.mkdir(exist_ok=True, parents=True)
        path.write_bytes(value.encode())
        if object_file:
            self.files[name] = [len(value), hashlib.sha256(value.encode()).hexdigest()]
        return path

    def test_manifest_scope(self):
        for path, (size, digest) in objects().items():
            self.assertGreater(size, 0)
            self.assertRegex(digest, r'^[a-f0-9]{64}$')
            self.assertTrue(path.startswith(('arcade-lab/', 'learn/', 'tell-a-story/media/film/',
                                              DEV, 'betas/thelastreading.com/', 'betas/stealthmate/',
                                              'betas/stealthmate_paper/', 'betas/arithmancer/')))
            self.assertTrue(path.endswith(('.mp4', '.data', '.wasm', '.data.unityweb',
                                           '.wasm.unityweb', '.bundle', '/android.bin')))

    def test_revised_contents_stay_local(self):
        obj = self.put('learn/watch.mp4', 'one', True)
        obj.write_bytes(b'two')
        self.assertFalse(publish(self.site, self.files, verify=False))
        self.assertEqual(obj.read_bytes(), b'two')
        self.assertIn('::warning::Changed or superseded object', self.log.getvalue())

    def test_probe_failure_cannot_prune(self):
        obj = self.put('learn/watch.mp4', 'data', True)
        with patch('publish.probe', side_effect=RuntimeError('missing')), self.assertRaises(RuntimeError):
            publish(self.site, self.files)
        self.assertTrue(obj.exists())

    def test_reject_traversal_and_wrong_directory(self):
        bad = {'../source.bin': [10, 'a' * 64]}
        with self.assertRaises(ValueError):
            publish(self.site, bad, verify=False)
        with self.assertRaises(ValueError):
            publish(self.site.parent, {}, verify=False)

    def test_no_pruning_if_reference_missing(self):
        obj = self.put('learn/stale.mp4', 'movie', True)
        self.put('learn/index.html', 'different source')
        with self.assertRaises(ValueError):
            publish(self.site, self.files, verify=False)
        self.assertTrue(obj.exists())

    def test_links_versioned_but_retry_and_loader_preserved(self):
        prefix = 'betas/thelastreading.com/v1/'
        obj = self.put(prefix + 'Build/game.wasm', 'bytes', True)
        page = self.put(prefix + 'index.html', "codeUrl:url('wasm'), frameworkUrl:url('framework.js')")
        publish(self.site, self.files, verify=False)
        self.assertFalse(obj.exists())
        self.assertIn(HOST, page.read_text())
        self.assertIn('?retry=', page.read_text())
        self.assertIn("frameworkUrl:url('framework.js')", page.read_text())

    def test_bundle_scope(self):
        obj = self.put(DEV + 'StreamingAssets/aa/WebGL/a.bundle', 'a', True)
        page = self.put(DEV + 'index.html', '<script src="./qa-bundles.js?v=1"></script>')
        rest = self.put('betas/arcadelab_release/index.html', 'pin')
        publish(self.site, self.files, verify=False)
        self.assertFalse(obj.exists())
        self.assertIn(HOST, page.read_text())
        self.assertIn('./qa-bundles.js?v=1', page.read_text())
        self.assertEqual(rest.read_text(), 'pin')

    def test_encrypted_only(self):
        self.put(REVIEW + 'android.bin', 'sealed', True)
        check = self.put(REVIEW + 'check.bin', 'check')
        self.put(REVIEW + 'index.html', '<script src="downloads.js"></script>')
        script = self.put(REVIEW + 'downloads.js', 'fetch("./" + id + ".bin", { cache: "no-store" })')
        publish(self.site, self.files, verify=False)
        self.assertIn('id === "android"', script.read_text())
        self.assertEqual('check', check.read_text())

    def test_video_bookmark_does_not_list_old_paths(self):
        self.put('learn/demo.mp4', 'sample', True)
        self.put('learn/index.html', '<video src="demo.mp4"></video>')
        publish(self.site, self.files, verify=False)
        missing = (self.site / '404.html').read_text(encoding='utf-8')
        self.assertNotIn('learn/demo.mp4', missing)
        self.assertIn(hashlib.sha256(b'/learn/demo.mp4').hexdigest(), missing)
        self.assertIn(hashlib.sha256(b'sample').hexdigest(), missing)

    def test_limits(self):
        self.put('betas/small/demo.bin', 'bytes')
        folders, count, estimate = measure(self.site)
        self.assertEqual(count, 2)
        self.assertEqual(folders['betas/small'], 5)
        self.assertGreater(estimate, sum(folders.values()))
        with (patch('budget.measure', return_value=(folders, count, STOP + 1)),
              patch.dict('os.environ', {'GITHUB_STEP_SUMMARY': ''}),
              patch('builtins.print'), self.assertRaises(SystemExit)):
            report(self.site)


if __name__ == '__main__':
    unittest.main()

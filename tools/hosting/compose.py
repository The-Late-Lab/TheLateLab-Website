"""Print a self-contained Raw Compose file. No tokens, host mounts or published ports."""
import json
from pathlib import Path
from textwrap import indent

ROOT = Path(__file__).resolve().parent


def block(value):
    return indent(value.strip().replace('$', '$$'), '        ')


def render():
    seed = (ROOT / 'install.py').read_text().split("if __name__")[0]
    manifest = json.loads((ROOT / 'objects.json').read_text())
    script = seed + 'seed(' + repr(manifest) + ')'
    config = (ROOT / 'objects.conf').read_text()
    return f"""services:
  seed:
    image: python:3.12-alpine
    restart: "no"
    mem_limit: 160m
    volumes:
      - site_objects:/volume
    command:
      - python
      - -u
      - -c
      - |
{block(script)}
  assets:
    image: nginx:1.29-alpine
    restart: unless-stopped
    mem_limit: 128m
    depends_on:
      seed:
        condition: service_completed_successfully
    networks:
      - dokploy-network
    volumes:
      - site_objects:/volume:ro
    entrypoint:
      - /bin/sh
      - -ec
      - |
        cat >/etc/nginx/conf.d/default.conf <<'CONFIG'
{block(config)}
        CONFIG
        exec nginx -g 'daemon off;'
    labels:
      - "traefik.enable=true"
      - "traefik.docker.network=dokploy-network"
      - "traefik.http.routers.tll-site-assets.rule=Host(\u0060games.thelatelab.com\u0060) && PathPrefix(\u0060/site-assets/\u0060)"
      - "traefik.http.routers.tll-site-assets.entrypoints=websecure"
      - "traefik.http.routers.tll-site-assets.tls=true"
      - "traefik.http.routers.tll-site-assets.service=tll-site-assets"
      - "traefik.http.services.tll-site-assets.loadbalancer.server.port=8080"
volumes:
  site_objects:
networks:
  dokploy-network:
    external: true"""


if __name__ == '__main__':
    print(render())

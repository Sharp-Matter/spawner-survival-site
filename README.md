# Spawner Survival website

Static site for GitHub Pages: `index.html` (home), `stats.html` (leaderboards).

- `site.js` holds the server address and the BlueMap link. Change them there.
- `data/stats.json` is written by the Spawner Survival plugin (served at `/api/stats.json` on the
  resource-pack web server). The workflow in `.github/workflows/pages.yml` copies it here every 10 minutes
  and republishes the site. Set the repository variable `STATS_SOURCE` to that URL.
- `CNAME` is the custom domain (sharpnetnetnet.net, with www redirecting to it). Players join with plain `sharpnetnetnet.net` through a DNS SRV record.

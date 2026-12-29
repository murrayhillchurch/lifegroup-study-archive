# LIFEgroup Study Archive

250 small-group studies written by the Murray Hill Church staff from 2012 to 2017. The collection is finished.

- `index.html` and `app.js` are the page. `studies.json` holds every study, one per line. `files/` has a PDF of each study, named in its line of `studies.json`.
- It's a plain website with no build step. Any web host can serve this folder as it is.
- The page asks search engines not to list it. Don't add a `robots.txt` that blocks the site, because search engines have to read the page to see that request.
- To fix a typo, edit that study's line in `studies.json` and replace its PDF in `files/`. The Word files to edit are in the church’s shared drive: Group Resources > LIFEgroup Studies.

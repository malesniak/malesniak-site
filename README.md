# malesniak.com

The MALESNIAK site. Hosted on Netlify.

## Posting to the blog

1. Open the `posts` folder (on GitHub, in your browser or on your phone).
2. Copy `_template.md`, rename it (the name becomes the address: `my-post.md` → malesniak.com/blog/my-post/).
3. Fill in the title, date and summary, write the post, and set `draft: false`.
4. Save / commit. Netlify rebuilds automatically; the post is live in about a minute, on /blog/ and in the homepage Writing section.

Photos for posts go in `posts/images/` and are used as `/blog/images/name.jpg`.

## Posts with a video

1. Upload the video to YouTube as **Unlisted** (Private videos do not play on the site).
2. Add `youtube:` with the video link to the post header, and publish the post.
3. Check the post, then switch the video to **Public**.

## Files

- `index.html` — the homepage
- `posts/` — blog posts (Markdown)
- `build.js` — turns posts into pages (Netlify runs it; nothing to do by hand)
- `_redirects` — sends old Squarespace links to the right place

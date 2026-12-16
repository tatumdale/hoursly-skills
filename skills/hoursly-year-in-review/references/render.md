# Render a vertical MP4

Use Node.js 20 or newer, Playwright with Chromium, and FFmpeg with libx264 and AAC. Check existing tools first. Install missing dependencies in a separate tools directory if authorised. Keep private input files outside it.

```sh
cd "$WORK/tools"
npm install --no-save playwright
npx playwright install chromium
node "$SKILL/scripts/render.cjs" "$WORK/review.html" "$WORK/review.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames "$WORK/review.mp4"
```

Create the tools directory first. The renderer resolves Playwright from the working directory. Set CHROME_PATH for an existing compatible Chromium executable. Use a fresh output name. Only render HTML generated from this template. The renderer synthesises a 138 BPM instrumental locally. No music download or API key is required.

Expect 900 frames, 1080 by 1920, 30 seconds and stereo sound. Inspect frames from every scene, transitions, long labels, final totals and any private content. Check the sound for gaps. If rendering is unavailable, deliver the HTML and state the missing dependency. The HTML plays silently and restarts on click after the end.

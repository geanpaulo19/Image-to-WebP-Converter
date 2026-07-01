# Image to WebP Converter

A fast, privacy-first, client-side tool that converts JPG, JPEG, and PNG images to optimized WebP format—100% in your browser. No files are ever uploaded anywhere.

## Features

- **Drag & drop** or click to upload images
- **Batch conversion**—convert multiple images at once
- **Quality slider** (10%–100%) with Small / Recommended / Best presets
- **Optional resize** with max width/height controls (maintains aspect ratio, never upscales)
- **Preserve transparency** for PNG images
- **Before/after preview** with side-by-side comparison
- **Individual or bulk download** of converted WebP files
- **Clear summary**—original size, converted size, percentage saved
- **Warns** if the WebP output is larger than the original
- **Fully client-side**—no server, no uploads, your images stay private

## How to Use

1. Open `index.html` in any modern browser
2. Drag images onto the upload area or click to browse
3. Adjust quality or resize settings if desired (sensible defaults are set)
4. Click **Convert to WebP**
5. Preview or download your optimized files

## Deploy on GitHub Pages

1. Push the contents of `image-to-webp-converter/` to a GitHub repository
2. Go to **Settings > Pages** in the repo
3. Under **Branch**, select `main` and folder `/ (root)` and click **Save**
4. Your app will be live at `https://<username>.github.io/<repo>/`

You can also upload the folder to any static host (Netlify, Vercel, S3, etc.)—just serve these four files.

## Browser Support

Works in all modern browsers that support the Canvas API and WebP encoding:

- **Chrome** 32+ (desktop and Android)
- **Firefox** 65+
- **Edge** 18+
- **Safari** 14+ (macOS 11+, iOS 14+)
- **Opera** 19+

## Project Structure

```
image-to-webp-converter/
├── index.html    — Semantic HTML structure
├── style.css     — Premium SaaS-style responsive design
├── script.js     — Conversion engine and UI logic
└── README.md     — This file
```

## How It Works

1. Images are read locally using the **FileReader API**
2. Each image is drawn onto a hidden **HTML Canvas**
3. The canvas is exported as a WebP blob via `canvas.toBlob('image/webp', quality)`
4. Metadata is automatically stripped (Canvas output contains none)
5. All processing happens in-memory on the client device

## License

MIT

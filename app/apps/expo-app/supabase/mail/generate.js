/* eslint-disable no-undef */

// Required modules
const fs = require("fs");
const path = require("path");
const ejs = require("ejs");
const { minify } = require("html-minifier");
const { config } = require("../../config");

// Define paths
const contentDir = path.join(__dirname, "content");
const partialsDir = path.join(__dirname, "partials");
const distDir = path.join(__dirname, "dist");

// Ensure the output directory exists
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir);
}

// Get the list of content files
const contentFiles = fs
  .readdirSync(contentDir)
  .filter((file) => file.endsWith(".ejs"));

// Minification options
const minifyOptions = {
  collapseWhitespace: true,
  removeComments: true,
  removeRedundantAttributes: true,
  useShortDoctype: true,
  removeEmptyAttributes: true,
  minifyCSS: true,
  minifyJS: true,
};

// Process each content file
contentFiles.forEach((contentFile) => {
  const outputFilePath = path.join(
    distDir,
    contentFile.replace(".ejs", ".html"),
  );

  // Path to layout.ejs
  const layoutFilePath = path.join(partialsDir, "layout.ejs");

  // Render the layout template with the content file passed as a variable
  ejs.renderFile(
    layoutFilePath,
    {
      contentFile: `../content/${contentFile}`,
      companyName: config.name,
    },
    (err, html) => {
      if (err) {
        console.error(`Error rendering ${contentFile}:`, err);
        return;
      }

      try {
        // Minify the rendered HTML
        const minifiedHtml = minify(html, minifyOptions);

        // Write the minified HTML to the output file
        fs.writeFile(outputFilePath, minifiedHtml, (writeErr) => {
          if (writeErr) {
            console.error(`Error writing ${outputFilePath}:`, writeErr);
          }
        });
      } catch (minifyErr) {
        console.error(`Error minifying ${contentFile}:`, minifyErr);
      }
    },
  );
});

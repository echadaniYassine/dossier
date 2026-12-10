// Pure function: where an image goes on a PDF page.
// PDF units are points (1 pt = 1/72 inch). Tested in page-layout.test.js.

export const PAGE_SIZES = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
};

export const MARGINS = { none: 0, small: 24, medium: 48 }; // ≈ 0, 8.5 mm, 17 mm

/**
 * @param {{ pageSize: "a4"|"letter"|"fit", orientation: "auto"|"portrait"|"landscape", margin: "none"|"small"|"medium" }} settings
 * @param {number} imageWidth  pixels (any unit, only the ratio matters)
 * @param {number} imageHeight
 * @returns {{ pageWidth, pageHeight, x, y, width, height }} in points
 */
export function layoutPage(settings, imageWidth, imageHeight) {
  const margin = MARGINS[settings.margin] ?? 0;
  const imageIsLandscape = imageWidth > imageHeight;

  let pageWidth;
  let pageHeight;

  if (settings.pageSize === "fit") {
    // Page takes the image's shape; its long side matches A4's long side.
    const long = PAGE_SIZES.a4.height - 2 * margin;
    const scale = long / Math.max(imageWidth, imageHeight);
    pageWidth = imageWidth * scale + 2 * margin;
    pageHeight = imageHeight * scale + 2 * margin;
  } else {
    const base = PAGE_SIZES[settings.pageSize] ?? PAGE_SIZES.a4;
    const landscape =
      settings.orientation === "landscape" || (settings.orientation === "auto" && imageIsLandscape);
    pageWidth = landscape ? base.height : base.width;
    pageHeight = landscape ? base.width : base.height;
  }

  // Fit the image inside the area between the margins, keep its ratio, center it.
  const boxWidth = pageWidth - 2 * margin;
  const boxHeight = pageHeight - 2 * margin;
  const scale = Math.min(boxWidth / imageWidth, boxHeight / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;

  return {
    pageWidth,
    pageHeight,
    width,
    height,
    x: (pageWidth - width) / 2,
    y: (pageHeight - height) / 2,
  };
}
import service from "astro/assets/services/sharp";
import sharp from "sharp";

// Keep the same encoder settings and resize by width to avoid cropping a
// fractional row of pixels in the screenshots' small text and thin chart lines.
sharp.concurrency(Math.min(8, sharp.concurrency()));

export default {
  ...service,
  transform(input, options, config) {
    return service.transform(input, { ...options, height: undefined }, config);
  },
} satisfies typeof service;

/**
 * Set by the shader warm-up (./shaderWarmup.ts) while a slot rasters off-screen work on a still screen:
 * the three.js loop skips its draws, so no visible frame is due while the GPU compiles a pipeline.
 */
export const frameHold = { on: false };

export type {
  AnnotationAxis,
  AnnotationBounds,
  AnnotationGeometry,
  AnnotationGeometryResult,
  AnnotationLabel,
  AnnotationLabelPlacement,
  AnnotationLabelSide,
  AnnotationLayoutInput,
  AnnotationLineGeometry,
  AnnotationLineStyle,
  AnnotationOutOfRange,
  AnnotationRangeGeometry,
  AnnotationTone,
  ChartAnnotation,
  RangeAnnotation,
  ReferenceLineAnnotation,
} from './annotation-types.ts';

export {
  ANNOTATION_LABEL_HEIGHT,
  ANNOTATION_LABEL_WIDTH_PER_CHAR,
  computeAnnotationLabelBounds,
  estimateAnnotationLabelSize,
} from './annotation-label-bounds.ts';
export { computeAnnotationGeometry } from './compute-annotation-geometry.ts';
export { resolveAnnotationValue } from './resolve-annotation-value.ts';
export { extendDomainForAnnotations } from './extend-domain-for-annotations.ts';
export type { ExtendDomainOptions } from './extend-domain-for-annotations.ts';
export {
  createBandAnnotation,
  createEventMarkerAnnotation,
  createGoalAnnotation,
  createThresholdAnnotation,
} from './annotation-helpers.ts';
export type { ThresholdOptions } from './annotation-helpers.ts';
export { createExtremaAnnotations } from './create-extrema-annotations.ts';
export type { ExtremaOptions } from './create-extrema-annotations.ts';

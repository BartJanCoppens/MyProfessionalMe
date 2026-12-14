// The catalogue rows copied to the Clearstream instance. Owner decision of 14 Dec 2026 (final, from the C.1 dry run): exactly these rows.
// The owner excluded L11, L12, L27, L32, L38, L40, L47, L66, L68 and B8 explicitly; every other row is not copied. This list, not the C.1 rule, decides.
export const COPY_LEARNING_IDS = ['L7', 'L8', 'L9', 'L10', 'L28', 'L29', 'L30', 'L33', 'L36', 'L37', 'L39', 'L41', 'L43', 'L45'] as const;
export const COPY_BUNDLE_IDS = ['B4'] as const;

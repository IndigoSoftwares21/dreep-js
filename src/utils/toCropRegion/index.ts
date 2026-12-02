interface ToCropRegionParams {
    crop: string;
}

interface CropRegion {
    left: number;
    top: number;
    width: number;
    height: number;
}

/**
 * Parses `left,top,width,height` the way the API does before signing, so the
 * crop lands in the signed payload as the same object. Anything that isn't
 * four numbers is returned unchanged — the API rejects it with a 400 anyway.
 */
const toCropRegion = ({ crop }: ToCropRegionParams): CropRegion | string => {
    const [left, top, width, height, ...rest] = crop.split(",").map(Number);

    if (
        left === undefined ||
        top === undefined ||
        width === undefined ||
        height === undefined ||
        rest.length > 0 ||
        [left, top, width, height].some((part) => Number.isNaN(part))
    ) {
        return crop;
    }

    return { left, top, width, height };
};

export default toCropRegion;

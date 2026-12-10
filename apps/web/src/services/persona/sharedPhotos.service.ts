import { SharedPhotosDto } from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import { MoveSharedPhotosDtoOutput } from "@myorg/shared/form";
import { FetchCustom, FetchCustomReturn } from "@/utils/api";

const JSON_HEADERS = { "Content-Type": "application/json" };
const base = FULL_PATH_ENDPOINT.sharedPhotos.path;

/** «Общая папка» админа: фото без персоны */
export default class SharedPhotosService {
    get: () => FetchCustomReturn<SharedPhotosDto>;
    /** В набор персоны */
    move: (body: MoveSharedPhotosDtoOutput) => FetchCustomReturn<void>;
    delete: (ids: string[]) => FetchCustomReturn<void>;

    constructor(api: FetchCustom) {
        this.get = () => api<SharedPhotosDto>(base, { method: "GET" });

        this.move = (body) =>
            api<void>(`${base}/${ENDPOINT.sharedPhotos.move.path}`, {
                method: "POST",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.delete = (ids) =>
            api<void>(base, {
                method: "DELETE",
                body: JSON.stringify({ ids }),
                headers: JSON_HEADERS,
            });
    }
}

// UC-501 / UC-503: la imagen de un grupo (propia o heredada) o un fondo de color.
import type { IGetGroupImage } from "../../../../core/application/repos/usecases/group-image-usecases";
import type { GroupImage } from "../../../../core/models/group-image";
import { useGroupImageUrl } from "../../hooks/group-image-states";
import "./group-image.css";

interface GroupPictureProps {
    getImage: IGetGroupImage;
    // null = no le toca ninguna.
    image: GroupImage | null;
    name: string;
}

export function GroupPicture({ getImage, image, name }: GroupPictureProps) {
    const url = useGroupImageUrl(getImage, image);

    return url
        ? <img className="group-picture" src={url} alt={`Imagen de ${name}`} />
        : <div className="group-picture group-picture-empty">{image ? "" : "Sin imagen"}</div>;
}

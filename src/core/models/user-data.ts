// UC-202: todo lo que POST /admin/users/detail entrega de una persona.
import type { ActivityRecord, ActivityType } from "./activity-record";
import type { Anthropometric } from "./anthropometric";
import type { UserRecord } from "./user-record";

// El correo solo viene en esta consulta, para poder contactar a la persona.
export interface UserProfile extends UserRecord {
    email: string;
    // UC-003: si tiene el rol de administrador (una API anterior no lo envía).
    isAdmin?: boolean;
}

export interface UserData {
    user: UserProfile;
    anthropometrics: Anthropometric[];
    activities: Record<ActivityType, ActivityRecord[]>;
}

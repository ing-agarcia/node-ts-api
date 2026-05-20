export type UserPrimitives = {
    id: number | null,
    name: string,
    email: string,
    passwordHash: string,
    roleId: number,
    role: { id: number; name: string } | undefined,
    groupId: number,
    group: { id: number; name: string } | undefined,
    managerId: number | null,
    manager: { id: number; name: string } | undefined,
    createdAt: Date
};
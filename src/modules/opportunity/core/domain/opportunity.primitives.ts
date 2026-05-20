export type OpportunityPrimitives = {
    id: number | null;
    ownerId: number;
    user?: { id: number; name: string; } | null;
    name: string;
    stage: string;
    probability: number;
    createdAt: Date | null;
};
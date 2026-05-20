export interface OpportunityResponseDTO {
    id: number | null,
    ownerId: number,
    ownerName: string | null,
    name: string,
    stage: string,
    probability: number,
    createdAt: Date | null,
}
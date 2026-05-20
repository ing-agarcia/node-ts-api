export interface OpportunityCreateDTO {
    id: number | null,
    ownerId: number,
    name: string,
    stage: string,
    probability: number,
}
import { ValidationError } from "@/shared/domain/errors/ValidationError.js";
import { OpportunityPrimitives } from "./opportunity.primitives.js";

export class OpportunityEntity {

    private constructor(
        public readonly id: number | null,
        public ownerId: number,
        public user: { id: number; name: string } | null,
        public name: string,
        public stage: string,
        public probability: number,
        public readonly createdAt: Date | null,
    ) { }

    static createOpportunity(
        id: number | null,
        ownerId: number,
        name: string,
        stage: string,
        probability: number
    ): OpportunityEntity {

        if (probability < 0 || probability > 100) {
            throw new ValidationError("Probability must be between 0 and 100");
        }

        if (!name || name.trim().length === 0) {
            throw new ValidationError("Name is required");
        }

        return new OpportunityEntity(
            id,
            ownerId,
            null,
            name,
            stage,
            probability,
            new Date()
        );
    }

    static fromPrimitives(
        data: OpportunityPrimitives
    ): OpportunityEntity {
        return new OpportunityEntity(
            data.id,
            data.ownerId,
            data.user ?? null,
            data.name,
            data.stage,
            data.probability,
            data.createdAt
        );
    }

    toPrimitives(): OpportunityPrimitives {
        return {
            id: this.id,
            ownerId: this.ownerId,
            name: this.name,
            stage: this.stage,
            probability: this.probability,
            createdAt: this.createdAt,
        };
    }


}
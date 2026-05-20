import { OpportunityRepository } from "../domain/opportunity.repository.js";
import { OpportunityEntity } from "../domain/opportunity.entity.js";
import { ConflictError } from "@/shared/domain/errors/ConflictError.js";
import { EventPublisher } from "./ports/event.publisher.js";
import { PaginatedResponse } from "@/shared/http/paginated.response.js";
import { OpportunityCreateDTO } from "./dto/opportunity.create.dto.js";
import { OpportunityMapperEntity } from "../domain/opportunity.mapper.entity.js";
import { OpportunityResponseDTO } from "./dto/opportunity.response.dto.js";
import { NotFoundError } from "@/shared/domain/errors/NotFoundError.js";

export class OpportunityService {

    constructor(
        private readonly opportunityRepository: OpportunityRepository,
        private readonly eventPublisher: EventPublisher
    ) { }

    async save(opportunity: OpportunityCreateDTO): Promise<OpportunityResponseDTO> {

        const existing = await this.opportunityRepository.findByName(opportunity.name);

        if (existing && existing.id !== opportunity.id) {
            throw new ConflictError("Opportunity name already exists");
        }

        const entity = OpportunityMapperEntity.toEntity(opportunity);

        const isNew = !entity.id;

        const previous = !isNew
            ? await this.opportunityRepository.findById(entity.id)
            : null;

        if (!isNew && !previous) {
            throw new NotFoundError("Opportunity not found");
        }
        const saved = await this.opportunityRepository.save(entity);

        await this.handleStageChanges(previous, saved);
        await this.handleProbabilityChanges(previous, saved);
        await this.handleCreation(isNew, saved);

        return OpportunityMapperEntity.toDto(saved);
    }

    async getOpportunities(
        userId: number,
        page: number,
        pageSize: number
    ): Promise<PaginatedResponse<OpportunityEntity>> {
        return this.opportunityRepository.findAll(userId, page, pageSize);
    }

    private async handleStageChanges(
        current: OpportunityEntity | null,
        opportunity: OpportunityEntity
    ): Promise<void> {

        if (!current) return;

        if (current.stage !== opportunity.stage) {

            await this.eventPublisher.publish({
                type: "STAGE_CHANGED",
                data: {
                    opportunityId: opportunity.id,
                    previousStage: current.stage,
                    newStage: opportunity.stage
                }
            });
        }
    }

    private async handleProbabilityChanges(
        current: OpportunityEntity | null,
        opportunity: OpportunityEntity
    ): Promise<void> {

        if (!current) return;

        if (current.probability !== opportunity.probability) {

            const probability = current.probability > opportunity.probability
                ? "PROBABILITY_DECREASED"
                : "PROBABILITY_INCREASED"

            await this.eventPublisher.publish({
                type: probability,
                data: {
                    opportunityId: opportunity.id,
                    previousProbability: current.probability,
                    newProbability: opportunity.probability
                }
            });
        }
    }

    private async handleCreation(
        isNew: boolean,
        opportunity: OpportunityEntity
    ): Promise<void> {

        if (!isNew) return;

        await this.eventPublisher.publish({
            type: "OPPORTUNITY_CREATED",
            data: opportunity
        });
    }

}
import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { OpportunityService } from "../opportunity.service.js";
import { EventPublisher } from "../ports/event.publisher.js";
import { OpportunityRepository } from "../../domain/opportunity.repository.js";
import { OpportunityEntity } from "../../domain/opportunity.entity.js";
import { OpportunityPrimitives } from "../../domain/opportunity.primitives.js";
import { OpportunityResponseDTO } from "../dto/opportunity.response.dto.js";

describe("OpportunityService", () => {

    let service: OpportunityService;

    let opportunityRepository: jest.Mocked<OpportunityRepository>;
    let eventPublisher: jest.Mocked<EventPublisher>;

    const buildOpportunityPrimitives = (
        overrides: Partial<OpportunityPrimitives> = {}
    ): OpportunityPrimitives => ({
        id: 5009,
        ownerId: 258,
        user: {
            id: 258,
            name: "Sales 42",
        },
        name: "Deal FY26 - 5009",
        stage: "Open",
        probability: 20,
        createdAt: new Date(),
        ...overrides,
    });

    const buildOpportunityEntity = (
        overrides: Partial<OpportunityPrimitives> = {}
    ): OpportunityEntity =>
        OpportunityEntity.fromPrimitives(
            buildOpportunityPrimitives(overrides)
        );

    const buildOpportunityResponseDTO = (
        overrides: Partial<OpportunityResponseDTO> = {}
    ): OpportunityResponseDTO => ({
        id: 5009,
        ownerId: 258,
        ownerName: "Sales 42",
        name: "Deal FY26 - 5009",
        stage: "Open",
        probability: 20,
        createdAt: new Date(),
        ...overrides,
    });

    beforeEach(() => {

        opportunityRepository = {
            save: jest.fn(),
            findAll: jest.fn(),
            findById: jest.fn(),
            findByName: jest.fn(),
        };

        eventPublisher = {
            publish: jest.fn(),
        };

        service = new OpportunityService(
            opportunityRepository,
            eventPublisher
        );

    });

    describe("save", () => {

        it("should create opportunity successfully", async () => {

            const request = buildOpportunityPrimitives({
                id: null,

            });

            const savedEntity = buildOpportunityEntity({
                id: 5009,
            });

            const expectedResponse = buildOpportunityResponseDTO({
                id: 5009,
                ownerId: 258,
            });

            opportunityRepository.findByName
                .mockResolvedValue(null);

            opportunityRepository.save
                .mockResolvedValue(savedEntity);

            const result = await service.save(request);

            expect(opportunityRepository.findByName)
                .toHaveBeenCalledWith("Deal FY26 - 5009");

            expect(opportunityRepository.save)
                .toHaveBeenCalled();

            expect(result)
                .toEqual(expectedResponse);

        });

        it("should throw error when name already exists", async () => {

            opportunityRepository.findByName
                .mockResolvedValue(buildOpportunityEntity({
                    id: 5009,
                }));

            await expect(
                service.save(buildOpportunityPrimitives({
                    id: 6000,
                }))
            ).rejects.toThrow(
                "Opportunity name already exists"
            );

            expect(opportunityRepository.save)
                .not.toHaveBeenCalled();
        });

        it("should throw error when opportunity does not exist", async () => {

            opportunityRepository.findById
                .mockResolvedValue(null);

            await expect(
                service.save(buildOpportunityPrimitives())
            ).rejects.toThrow(
                "Opportunity not found"
            );

            expect(opportunityRepository.save)
                .not.toHaveBeenCalled();

            expect(eventPublisher.publish)
                .not.toHaveBeenCalled();

        });

    });

    describe("events", () => {

        it("should not publish events when stage and probability do not change", async () => {

            opportunityRepository.findById.mockResolvedValue(buildOpportunityEntity());

            opportunityRepository.save.mockResolvedValue(buildOpportunityEntity({
                ownerId: 259,
                name: "Deal FY26 - 7000",
            }) as any);

            const result = await service.save(buildOpportunityPrimitives({
                ownerId: 259,
                name: "Deal FY26 - 7000",
            }));

            expect(opportunityRepository.save)
                .toHaveBeenCalled();

            expect(eventPublisher.publish)
                .not.toHaveBeenCalled();

            expect(result.name)
                .toBe("Deal FY26 - 7000");
        });

        it("should publish stage changed event", async () => {

            const previousOpportunity = buildOpportunityEntity();

            opportunityRepository.findById
                .mockResolvedValue(previousOpportunity);

            opportunityRepository.save.mockResolvedValue(buildOpportunityEntity({
                stage: "Upside",
                probability: 40,
            }));

            const result = await service.save(buildOpportunityPrimitives({
                stage: "Upside",
                probability: 40,
            }));

            expect(eventPublisher.publish)

                .toHaveBeenCalledTimes(2);

            expect(eventPublisher.publish)
                .toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: "STAGE_CHANGED",
                        data: {
                            opportunityId: result.id,
                            previousStage: previousOpportunity.stage,
                            newStage: result.stage,
                        }
                    })
                );

            const probabilityEventType = previousOpportunity.probability > result.probability
                ? "PROBABILITY_DECREASED"
                : "PROBABILITY_INCREASED"

            expect(eventPublisher.publish)
                .toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: probabilityEventType,
                        data: {
                            opportunityId: result.id,
                            previousProbability: previousOpportunity.probability,
                            newProbability: result.probability
                        }
                    })
                );

        });

        it("should publish probability increased event", async () => {

            const previousOpportunity = buildOpportunityEntity({
                stage: "Upside",
                probability: 40,
            });

            opportunityRepository.findById
                .mockResolvedValue(previousOpportunity);

            opportunityRepository.save.mockResolvedValue(buildOpportunityEntity({
                stage: "Upside",
                probability: 50,
            }));

            const result = await service.save(buildOpportunityPrimitives({
                stage: "Upside",
                probability: 50,
            }));

            expect(opportunityRepository.save)
                .toHaveBeenCalled();

            expect(eventPublisher.publish)
                .toHaveBeenCalledTimes(1);

            expect(eventPublisher.publish)
                .toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: "PROBABILITY_INCREASED",
                        data: {
                            opportunityId: result.id,
                            previousProbability: previousOpportunity.probability,
                            newProbability: result.probability
                        }
                    })
                );

            expect(eventPublisher.publish)
                .not.toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: "STAGE_CHANGED"
                    })
                );

        });

        it("should publish probability decreased event", async () => {

            const previousOpportunity = buildOpportunityEntity({
                stage: "Upside",
                probability: 60,
            });

            opportunityRepository.findById
                .mockResolvedValue(previousOpportunity);

            opportunityRepository.save.mockResolvedValue(buildOpportunityEntity({
                stage: "Upside",
                probability: 50,
            }));

            const result = await service.save(buildOpportunityPrimitives({
                stage: "Upside",
                probability: 50,
            }));

            expect(opportunityRepository.save)
                .toHaveBeenCalled();

            expect(eventPublisher.publish)
                .toHaveBeenCalledTimes(1);

            expect(eventPublisher.publish)
                .toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: "PROBABILITY_DECREASED",
                        data: {
                            opportunityId: result.id,
                            previousProbability: previousOpportunity.probability,
                            newProbability: result.probability
                        }
                    })
                );

            expect(eventPublisher.publish)
                .not.toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: "STAGE_CHANGED"
                    })
                );

        });

        it("should not publish events when nothing changes", async () => {

            const previousOpportunity = buildOpportunityEntity();

            opportunityRepository.findById
                .mockResolvedValue(previousOpportunity);

            opportunityRepository.save.mockResolvedValue(buildOpportunityEntity());

            const result = await service.save(buildOpportunityPrimitives());

            expect(opportunityRepository.save)
                .toHaveBeenCalled();

            expect(eventPublisher.publish)
                .not.toHaveBeenCalled();

            expect(result.stage)
                .toBe("Open");

            expect(result.probability)
                .toBe(20);

        });

    });

    describe("validation", () => {

        it("should throw error when probability is greater than 100", async () => {

            await expect(
                service.save(buildOpportunityPrimitives({
                    probability: 120,
                }))
            ).rejects.toThrow(
                "Probability must be between 0 and 100"
            );

            expect(opportunityRepository.save)
                .not.toHaveBeenCalled();

            expect(eventPublisher.publish)
                .not.toHaveBeenCalled();

        });

        it("should throw error when probability is less than 0", async () => {

            await expect(
                service.save(buildOpportunityPrimitives({
                    probability: -10,
                }))
            ).rejects.toThrow(
                "Probability must be between 0 and 100"
            );

            expect(opportunityRepository.save)
                .not.toHaveBeenCalled();

            expect(eventPublisher.publish)
                .not.toHaveBeenCalled();

        });

    });


});
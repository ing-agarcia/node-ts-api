import { OpportunityResponseDTO } from "../../application/dto/opportunity.response.dto.js";
import { OpportunityService } from "../../application/opportunity.service.js";
import { OpportunityEntity } from "../../domain/opportunity.entity.js";
import { OpportunityPrimitives } from "../../domain/opportunity.primitives.js";
import { OpportunityController } from "../opportunity.controller.js";

const buildOpportunityPrimitives = (
    overrides: Partial<OpportunityPrimitives> = {}
): OpportunityPrimitives => ({
    id: null,
    ownerId: 100,
    user: {
        id: 100,
        name: "Sales 100",
    },
    name: "Deal FY26 - 100",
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
    id: 101,
    ownerId: 100,
    ownerName: "Sales 100",
    name: "Deal FY26 - 100",
    stage: "Open",
    probability: 20,
    createdAt: new Date(),
    ...overrides,
});

describe("OpportunityController", () => {

    let controller: OpportunityController;

    let opportunityService: jest.Mocked<OpportunityService>;

    let req: any;

    let res: any;

    beforeEach(() => {

        opportunityService = {
            save: jest.fn(),
            getOpportunities: jest.fn(),
        } as any;

        controller = new OpportunityController(
            opportunityService
        );

        req = {
            body: buildOpportunityPrimitives(),
        };

        res = {
            json: jest.fn(),
        };

    });

    describe("save", () => {

        it("should create opportunity successfully", async () => {

            const response = buildOpportunityResponseDTO();

            opportunityService.save
                .mockResolvedValue(response);

            await controller.createOpportunity(req, res);

            expect(opportunityService.save)
                .toHaveBeenCalledTimes(1);

            expect(res.json)
                .toHaveBeenCalledTimes(1);

            expect(opportunityService.save)
                .toHaveBeenCalledWith(req.body);

            expect(res.json)
                .toHaveBeenCalledWith(response);
        });
    });

    describe("getOpportunities", () => {

        it("should return paginated opportunities", async () => {

            req.query = {
                page: "0",
                pageSize: "50",
            };

            req.user = {
                id: 100,
            };

            const serviceResult = {
                data: [
                    buildOpportunityEntity(),
                    buildOpportunityEntity({
                        id: 100,
                        name: "Deal FY26 - 101",
                    }),
                ],
                total: 2,
                page: 0,
                pageSize: 50,
            };

            opportunityService.getOpportunities
                .mockResolvedValue(serviceResult);

            await controller.getOpportunities(req, res);

            expect(opportunityService.getOpportunities)
                .toHaveBeenCalledWith(
                    100,
                    0,
                    50
                );

            expect(res.json)
                .toHaveBeenCalledTimes(1);

            expect(res.json)
                .toHaveBeenCalledWith(
                    expect.objectContaining({
                        total: 2,
                        page: 0,
                        pageSize: 50,
                    })
                );
        });

        it("should throw unauthorized error when user is missing", async () => {

            req.query = {
                page: "0",
                pageSize: "50",
            };

            req.user = undefined;

            await expect(
                controller.getOpportunities(req, res)
            ).rejects.toThrow(
                "Unauthorized"
            );

            expect(opportunityService.getOpportunities)
                .not.toHaveBeenCalled();

        });

        it("should use default pagination values when page and pageSize are not provided", async () => {

            req.query = {};

            req.user = {
                id: 100,
            };

            const serviceResult = {
                data: [
                    buildOpportunityEntity(),
                    buildOpportunityEntity({
                        id: 100,
                        name: "Deal FY26 - 101",
                    }),
                ],
                total: 2,
                page: 0,
                pageSize: 50,
            };

            opportunityService.getOpportunities
                .mockResolvedValue(serviceResult);

            await controller.getOpportunities(req, res);

            expect(opportunityService.getOpportunities)
                .toHaveBeenCalledWith(
                    100,
                    0,
                    50
                );

            expect(res.json)
                .toHaveBeenCalledTimes(1);

            expect(res.json)
                .toHaveBeenCalledWith(
                    expect.objectContaining({
                        total: 2,
                        page: 0,
                        pageSize: 50,
                    })
                );

        });

    });


});
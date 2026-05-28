import request from "supertest";
import express from "express";
import cors from "cors";

const mockCreateOpportunity = jest.fn();

const mockGetOpportunities = jest.fn(
    async (req, res) => {
        return res.json({
            data: [],
            total: 0,
            page: 0,
            pageSize: 50,
        });
    }
);

const mockAuthenticate = jest.fn(
    (req: any, res: any, next: any) => {

        req.user = {
            id: 100,
            email: "root@company.com",
            roleId: 1,
        };

        next();
    }
);

jest.mock("@/container.js", () => ({
    authMiddleware: {
        authenticate: mockAuthenticate,

        authorize: () => (
            req: any,
            res: any,
            next: any
        ) => next(),
    },

    opportunityController: {
        createOpportunity: mockCreateOpportunity,
        getOpportunities: mockGetOpportunities,
    },
}));

let app: express.Express;

describe("OpportunityRoutes", () => {

    beforeAll(async () => {

        const { default: opportunityRoutes } =
            await import("../opportunity.routes.js");

        app = express();

        app.use(cors());
        app.use(express.json());

        app.use("/opportunities", opportunityRoutes);

    });

    beforeEach(() => {

        jest.clearAllMocks();

    });

    describe("POST /opportunities", () => {

        it("should create opportunity", async () => {

            mockCreateOpportunity.mockImplementation(
                async (req: any, res: any) => {

                    return res.json({
                        id: 1,
                        ownerId: 100,
                        user: {
                            id: 100,
                            name: "Sales 100",
                        },
                        name: "Deal FY26 - 100",
                        stage: "Open",
                        probability: 20,
                        createdAt: new Date(),
                    });


                }
            );

            const response = await request(app)
                .post("/opportunities").send({
                    ownerId: 100,
                    name: "Deal FY26 - 100",
                    stage: "Open",
                    probability: 20,
                });

            expect(response.status)
                .toBe(200);

            expect(response.body.id)
                .toBe(1);

            expect(response.body.name)
                .toBe("Deal FY26 - 100");

            expect(mockCreateOpportunity)
                .toHaveBeenCalledTimes(1);

        });

    });

    describe("GET /opportunities", () => {

        it("should return opportunities", async () => {

            mockGetOpportunities.mockImplementation(
                async (req: any, res: any) => {

                    return res.json({
                        data: [
                            {
                                id: 100,
                                name: "Deal FY26 - 100",
                            },
                        ],
                        total: 1,
                        page: 0,
                        pageSize: 50,
                    });

                }
            );

            const response = await request(app)
                .get("/opportunities");

            expect(response.status)
                .toBe(200);

            expect(response.body.total)
                .toBe(1);

            expect(response.body.data)
                .toHaveLength(1);

            expect(mockGetOpportunities)
                .toHaveBeenCalledTimes(1);

        });

        it("should return unauthorized when authentication fails", async () => {

            mockAuthenticate.mockImplementation(
                (req: any, res: any) => {

                    return res.status(401).json({
                        message: "Unauthorized"
                    });

                }
            );

            const response = await request(app)
                .get("/opportunities");

            expect(response.status)
                .toBe(401);

            expect(response.body.message)
                .toBe("Unauthorized");

            expect(mockGetOpportunities)
                .not.toHaveBeenCalled();

        });

    });

});
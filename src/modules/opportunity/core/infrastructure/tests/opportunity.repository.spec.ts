import { beforeEach, describe, expect, it, beforeAll, afterAll } from "@jest/globals";

import { sequelizeInstance } from "@/config/db.js";
import { OpportunityRepositoryImpl } from "../opportunity.repository.impl.js";
import { OpportunityModel } from "../models/opportunity.model.js";
import { OpportunityPrimitives } from "../../domain/opportunity.primitives.js";
import { OpportunityEntity } from "../../domain/opportunity.entity.js";
import { UserModel } from "@/modules/user/infrastructure/models/user.model.js";
import { RoleModel } from "@/modules/role/infrastructure/models/role.model.js";
import { GroupModel } from "@/modules/group/infrastructure/models/group.model.js";
import { UserHierarchyModel } from "@/modules/user/infrastructure/models/user.hierarchy.model.js";

const buildOpportunityPrimitives = (
    overrides: Partial<OpportunityPrimitives> = {}
): OpportunityPrimitives => ({
    id: null,
    ownerId: testUser.id,
    user: {
        id: testUser.id,
        name: testUser.name,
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

const buildUserModel = (
    overrides = {}
) => ({
    id: 1,
    name: "User Root",
    email: "root@company.com",
    passwordHash: "eduardohash",
    roleId: 1,
    groupId: 1,
    managerId: null,
    createdAt: new Date(),
    ...overrides,
});

async function clearDatabase() {

    await OpportunityModel.destroy({ where: {}, force: true });

    await UserHierarchyModel.destroy({ where: {}, force: true });

    await UserModel.destroy({ where: {}, force: true });

    await GroupModel.destroy({ where: {}, force: true });

    await RoleModel.destroy({ where: {}, force: true });

}

let testUser: UserModel;
let managerUser: UserModel;
let salesUser1: UserModel;
let salesUser2: UserModel;

async function createSalesHierarchy() {

    const role = await RoleModel.create({
        name: "Manager"
    });

    const group = await GroupModel.create({
        name: "Group 2"
    });

    managerUser = await UserModel.create(buildUserModel({
        id: null,
        name: "Manager",
        email: "manager@company.com",
        roleId: role.id,
        groupId: group.id,
        managerId: testUser.id,
    }));

    await UserHierarchyModel.create({
        parentUserId: testUser.id,
        childUserId: managerUser.id,
    });

    salesUser1 = await UserModel.create(buildUserModel({
        id: null,
        name: "Sales 1",
        email: "sales1@company.com",
        roleId: role.id,
        groupId: group.id,
        managerId: managerUser.id,
    }));

    await UserHierarchyModel.create({
        parentUserId: managerUser.id,
        childUserId: salesUser1.id,
    });

    salesUser2 = await UserModel.create(buildUserModel({
        id: null,
        name: "Sales 2",
        email: "sales2@company.com",
        roleId: role.id,
        groupId: group.id,
        managerId: managerUser.id,
    }));

    await UserHierarchyModel.create({
        parentUserId: managerUser.id,
        childUserId: salesUser2.id,
    });

}

describe("OpportunityRepositoryImpl", () => {

    let repository: OpportunityRepositoryImpl;

    beforeAll(async () => {

        await sequelizeInstance.sync({
            force: true,
        });

        repository = new OpportunityRepositoryImpl();

    });

    beforeEach(async () => {

        await clearDatabase();

        const role = await RoleModel.create({
            name: "Root"
        });

        const group = await GroupModel.create({
            name: "Group 1"
        });

        testUser = await UserModel.create(buildUserModel({
            id: null,
            roleId: role.id,
            groupId: group.id,
        }));

        await createSalesHierarchy();

    });

    afterAll(async () => {

        await sequelizeInstance.close();

    });

    describe("save", () => {

        it("should persist opportunity successfully", async () => {

            const opportunity = buildOpportunityEntity({
                id: null,
            });

            const result = await repository.save(opportunity);

            expect(result.id)
                .toBeDefined();

            expect(result.name)
                .toBe("Deal FY26 - 100");

            expect(result.ownerId)
                .toBe(testUser.id);

            expect(result.stage)
                .toBe("Open");

            expect(result.probability)
                .toBe(20);

        });

        it("should update opportunity successfully", async () => {

            const saved = await repository.save(
                buildOpportunityEntity({
                    id: null,
                })
            );

            const updated = await repository.save(
                buildOpportunityEntity({
                    id: saved.id,
                    probability: 30,
                })
            );

            const persisted = await OpportunityModel.findByPk(saved.id!);

            expect(updated.id)
                .toBe(saved.id);

            expect(updated.probability)
                .toBe(30);

            expect(persisted?.probability)
                .toBe(30);

        });

    });

    describe("findById", () => {

        it("should find opportunity by Id", async () => {

            const opportunity = buildOpportunityEntity({
                id: null,
            });

            const saved = await repository.save(opportunity);

            const result = await repository.findById(saved.id!);

            expect(result)
                .not.toBeNull();

            expect(result?.id)
                .toBe(saved.id);

            expect(result?.name)
                .toBe("Deal FY26 - 100");

        });

        it("should return null when opportunity does not exist", async () => {

            const opportunity = buildOpportunityEntity({
                id: 100,
            });

            const result = await repository.findById(opportunity.id!);

            expect(result)
                .toBeNull();


        });

    });

    describe("findByName", () => {

        it("should find opportunity by Name", async () => {

            const opportunity = buildOpportunityEntity({
                id: null,
            });

            const saved = await repository.save(opportunity);

            const result = await repository.findByName(saved.name);

            expect(result)
                .not.toBeNull();

            expect(result?.id)
                .toBe(saved.id);

            expect(result?.name)
                .toBe("Deal FY26 - 100");

        });

        it("should return null when opportunity does not exist", async () => {

            const opportunity = buildOpportunityEntity({
                name: "Deal FY26 - 500",
            });

            const result = await repository.findByName(opportunity.name);

            expect(result)
                .toBeNull();

        });

    });

    describe("findAll", () => {

        it("should return empty result when child users have no opportunities", async () => {

            const result = await repository.findAll(
                testUser.id,
                0,
                10
            );

            expect(result.data)
                .toEqual([]);

            expect(result.total)
                .toBe(0);

        });

        it("should return paginated opportunities for child users", async () => {

            const opportunity1 = buildOpportunityEntity({
                id: null,
                ownerId: salesUser1.id,
                user: {
                    id: salesUser1.id,
                    name: salesUser1.name,
                },
            });
            await repository.save(opportunity1);

            const opportunity2 = buildOpportunityEntity({
                id: null,
                ownerId: salesUser2.id,
                user: {
                    id: salesUser2.id,
                    name: salesUser2.name,
                },
            });
            await repository.save(opportunity2);

            const result = await repository.findAll(
                managerUser.id,
                0,
                10
            );

            expect(
                result.data.every(
                    o => [salesUser1.id, salesUser2.id].includes(o.ownerId)
                )
            ).toBe(true);

            expect(result.total)
                .toBe(2);

            expect(result.data)
                .toHaveLength(2);

            expect(result.data[0].ownerId)
                .toBeDefined();

        });

        it("should paginate opportunities correctly", async () => {

            await repository.save(
                buildOpportunityEntity({
                    id: null,
                    name: "Deal A",
                    ownerId: salesUser1.id,
                    user: {
                        id: salesUser1.id,
                        name: salesUser1.name,
                    },
                })
            );

            await repository.save(
                buildOpportunityEntity({
                    id: null,
                    name: "Deal B",
                    ownerId: salesUser1.id,
                    user: {
                        id: salesUser1.id,
                        name: salesUser1.name,
                    },
                })
            );

            const page1 = await repository.findAll(
                managerUser.id,
                0,
                1
            );

            const page2 = await repository.findAll(
                managerUser.id,
                1,
                1
            );

            expect(page1.data[0].id)
                .not.toBe(page2.data[0].id);

        });

    });

});
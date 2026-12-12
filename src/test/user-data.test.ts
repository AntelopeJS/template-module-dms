import { assertUserDataContract } from "@antelopejs/interface-dms/user-data-contract";

describe("[integration] user data contract", () => {
  it("keeps nothing about users: the module registers no table", async () => {
    await assertUserDataContract({ userData: "none", tables: [] });
  });
});

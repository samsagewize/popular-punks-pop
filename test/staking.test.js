import { expect } from "chai";
import hre from "hardhat";

const { ethers, network } = hre;

async function expectRevert(promise, message) {
  try {
    await promise;
  } catch (error) {
    expect(error.message).to.include(message);
    return;
  }

  throw new Error(`Expected revert containing "${message}"`);
}

describe("$POP staking", function () {
  async function deployFixture(rewardRate = ethers.parseEther("1")) {
    const [admin, holder, other] = await ethers.getSigners();

    const MockPopularPunks = await ethers.getContractFactory("MockPopularPunks");
    const punks = await MockPopularPunks.deploy();
    await punks.waitForDeployment();

    const PopularToken = await ethers.getContractFactory("PopularToken");
    const pop = await PopularToken.deploy(admin.address);
    await pop.waitForDeployment();

    const PopularPunksStaking = await ethers.getContractFactory("PopularPunksStaking");
    const staking = await PopularPunksStaking.deploy(
      admin.address,
      await punks.getAddress(),
      await pop.getAddress(),
      rewardRate
    );
    await staking.waitForDeployment();

    await pop.grantRole(await pop.MINTER_ROLE(), await staking.getAddress());
    await punks.mint(holder.address, 81);
    await punks.mint(holder.address, 560);

    return { admin, holder, other, punks, pop, staking };
  }

  it("uses a fixed 8,850,000 POP cap with no premint", async function () {
    const { pop } = await deployFixture();

    expect(await pop.name()).to.equal("Popular Token");
    expect(await pop.symbol()).to.equal("POP");
    expect(await pop.cap()).to.equal(ethers.parseEther("8850000"));
    expect(await pop.totalSupply()).to.equal(0n);
  });

  it("locks Popular Punks and mints staking rewards", async function () {
    const { holder, punks, pop, staking } = await deployFixture();

    await punks.connect(holder).setApprovalForAll(await staking.getAddress(), true);
    await staking.connect(holder).stake([81]);

    expect(await punks.ownerOf(81)).to.equal(await staking.getAddress());
    expect(await staking.stakedBalance(holder.address)).to.equal(1n);

    await network.provider.send("evm_increaseTime", [10]);
    await network.provider.send("evm_mine");

    await staking.connect(holder).claim([81]);
    expect((await pop.balanceOf(holder.address)) > 0n).to.equal(true);
  });

  it("unlocks the NFT and claims pending rewards on unstake", async function () {
    const { holder, punks, pop, staking } = await deployFixture();

    await punks.connect(holder).setApprovalForAll(await staking.getAddress(), true);
    await staking.connect(holder).stake([81]);

    await network.provider.send("evm_increaseTime", [5]);
    await network.provider.send("evm_mine");

    await staking.connect(holder).unstake([81]);
    expect(await punks.ownerOf(81)).to.equal(holder.address);
    expect((await pop.balanceOf(holder.address)) > 0n).to.equal(true);
  });

  it("blocks another wallet from claiming or unstaking", async function () {
    const { holder, other, punks, staking } = await deployFixture();

    await punks.connect(holder).setApprovalForAll(await staking.getAddress(), true);
    await staking.connect(holder).stake([81]);

    await expectRevert(staking.connect(other).claim([81]), "not staker");
    await expectRevert(staking.connect(other).unstake([81]), "not staker");
  });

  it("caps rewards at the max POP supply", async function () {
    const { holder, punks, pop, staking } = await deployFixture(ethers.parseEther("10000000"));

    await punks.connect(holder).setApprovalForAll(await staking.getAddress(), true);
    await staking.connect(holder).stake([81]);

    await network.provider.send("evm_increaseTime", [1]);
    await network.provider.send("evm_mine");

    await staking.connect(holder).claim([81]);
    expect(await pop.totalSupply()).to.equal(await pop.cap());
  });

  it("rejects unrelated NFTs sent directly to staking", async function () {
    const { holder, staking } = await deployFixture();
    const MockPopularPunks = await ethers.getContractFactory("MockPopularPunks");
    const unrelated = await MockPopularPunks.deploy();
    await unrelated.waitForDeployment();

    await unrelated.mint(holder.address, 999);

    await expectRevert(
      unrelated
        .connect(holder)
        ["safeTransferFrom(address,address,uint256)"](
          holder.address,
          await staking.getAddress(),
          999
        ),
      "unsupported nft"
    );
  });
});

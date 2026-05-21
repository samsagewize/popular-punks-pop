import hre from "hardhat";

const { ethers } = hre;

async function main() {
  const [deployer] = await ethers.getSigners();
  const popularPunksContract = process.env.POPULAR_PUNKS_CONTRACT;
  const rewardRate = process.env.POP_REWARD_RATE_PER_SECOND || "0";

  if (!ethers.isAddress(popularPunksContract)) {
    throw new Error("Set POPULAR_PUNKS_CONTRACT in .env before deploying");
  }

  console.log(`Deploying $POP contracts from ${deployer.address}`);

  const PopularToken = await ethers.getContractFactory("PopularToken");
  const popToken = await PopularToken.deploy(deployer.address);
  await popToken.waitForDeployment();
  const popTokenAddress = await popToken.getAddress();
  console.log(`PopularToken deployed: ${popTokenAddress}`);

  const PopularPunksStaking = await ethers.getContractFactory("PopularPunksStaking");
  const staking = await PopularPunksStaking.deploy(
    deployer.address,
    popularPunksContract,
    popTokenAddress,
    rewardRate
  );
  await staking.waitForDeployment();
  const stakingAddress = await staking.getAddress();
  console.log(`PopularPunksStaking deployed: ${stakingAddress}`);

  const minterRole = await popToken.MINTER_ROLE();
  const grantTx = await popToken.grantRole(minterRole, stakingAddress);
  await grantTx.wait();
  console.log(`Granted POP MINTER_ROLE to ${stakingAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

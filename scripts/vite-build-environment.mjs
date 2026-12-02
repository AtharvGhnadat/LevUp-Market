const args = process.argv.slice(2);
const developmentBuild = args.some(
  (arg, index) =>
    arg === "--mode=development" ||
    arg === "-m=development" ||
    ((arg === "--mode" || arg === "-m") && args[index + 1] === "development"),
);

// An ordinary storefront build always uses the production runtime, including on Vercel.
if (!developmentBuild) process.env.NODE_ENV = "production";

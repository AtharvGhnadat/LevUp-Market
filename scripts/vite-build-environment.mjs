const args = process.argv.slice(2);
const developmentBuild = args.some(
  (arg, index) =>
    arg === "--mode=development" ||
    arg === "-m=development" ||
    ((arg === "--mode" || arg === "-m") && args[index + 1] === "development"),
);

// Keep a local dotenv NODE_ENV=development from changing an ordinary production build.
if (!developmentBuild) process.env.NODE_ENV ??= "production";

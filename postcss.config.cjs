const postcss = require("postcss");
const postcssImport = require("postcss-import");
const advancedVariables = require("postcss-advanced-variables");
const postcssNested = require("postcss-nested");

const preprocessCss = {
    postcssPlugin: "preprocess-css",
    async Once(root, { result }) {
        const processed = await postcss([
            postcssImport(),
            advancedVariables(),
            postcssNested(),
        ]).process(root.toString(), {
            from: result.opts.from,
        });

        root.removeAll();
        root.append(processed.root.nodes);
    },
};

module.exports = {
    plugins: [
        preprocessCss,
        require("tailwindcss")("./tailwind.config.cjs"),
        require("autoprefixer")(),
    ],
};

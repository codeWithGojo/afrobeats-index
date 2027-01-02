const fs=require('node:fs');
require('./unbundle-css.cjs');
fs.writeFileSync('index.html',fs.readFileSync('templates/app.html','utf8').replaceAll('{{SITE_URL}}',require('../site-url.js').SITE_URL));
require('./sync-editorial.cjs');
require('./sync-release-audit.cjs');
const {execFileSync}=require('node:child_process');
const path=require('node:path');
execFileSync(process.execPath,[path.join(path.dirname(require.resolve('tailwindcss/package.json')),'lib/cli.js'),'-i','styles/tailwind.css','-o','assets/tailwind.css','--minify'],{stdio:'inherit'});
const {buildSync}=require('esbuild');
require('./sync-streaming.cjs');
require('./export-data.cjs');
require('./build-boards.cjs');
require('./build-roster.cjs');
require('./build-discographies.cjs');
require('./build-history.cjs');
require('./sync-player-cards.cjs');
require('./render-current.cjs');
require('./render-discovery.cjs');
require('./render-premium.cjs');
require('./render-reader.cjs');
require('./render-trust.cjs');
require('./render-routes.cjs');
require('./render-upcoming.cjs');
require('./render-rankings.cjs');
require('./render-boards.cjs');
require('./render-breakout.cjs');
require('./render-stats.cjs');
require('./render-my-index.cjs');
require('./render-sponsors.cjs');
require('./build-health.cjs');
require('./render-health.cjs');
require('./render-publishing.cjs');
require('./render-visuals.cjs');
require('./render-touring.cjs');
buildSync({entryPoints:['account-client.js'],bundle:true,format:'esm',target:'es2022',outfile:'assets/account.js',minify:true});

buildSync({entryPoints:['scripts/scenario-client.js'],bundle:true,format:'iife',outfile:'assets/board-engine.js',minify:true});

buildSync({entryPoints:["scripts/chart-orbit.js"],bundle:true,format:"iife",target:"es2020",outfile:"assets/chart-orbit.js",minify:true});

// Shared typed Motion components are bundled for the existing vanilla pages.
buildSync({entryPoints:["src/motion/index.tsx"],bundle:true,format:"iife",target:"es2022",outfile:"assets/motion.js",minify:true,jsx:"automatic"});

// Focused GSAP reveal for the Current 50 top-three podium.
buildSync({entryPoints:["src/motion/podium.ts"],bundle:true,format:"iife",target:"es2022",outfile:"assets/podium-motion.js",minify:true});

// Focused Motion layer for liquid-glass feedback and ranking layout transitions.
buildSync({entryPoints:["src/motion/Glass.tsx"],bundle:true,format:"iife",target:"es2022",outfile:"assets/glass-motion.js",minify:true,jsx:"automatic"});

// Shared layout polish is linked last so it can correct earlier page styles.
require("./render-onboarding.cjs");
require("./render-legal.cjs");
require("./render-seo.cjs");
require("./inject-polish.cjs");
require("./slim-current.cjs");
require("./bundle-css.cjs");

import { dts } from 'rollup-plugin-dts';

export default {
    input: './ClaicyScriptLang/LibraryClaicyScript.ts',

    output: {
        file: './ClaicyScriptCompiled/ClaicyScriptPacked.d.ts',
        format: 'es'
    },

    plugins: [dts()]
};
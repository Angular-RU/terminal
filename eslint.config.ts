import taiga from '@taiga-ui/eslint-plugin-experience-next';

export default [
    {ignores: ['dist/**']},
    ...taiga.configs.recommended,
    {
        files: ['*.config.ts'],
        languageOptions: {
            parserOptions: {projectService: {allowDefaultProject: ['*.config.ts']}},
        },
    },
    {
        // No license has been selected for this repository yet.
        files: ['package.json'],
        rules: {'package-json/require-license': 'off'},
    },
];

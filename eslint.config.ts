import taiga from '@taiga-ui/eslint-plugin-experience-next';

export default [
    {ignores: ['dist/**']},
    ...taiga.configs.recommended,
    {
        files: ['*.config.ts'],
        languageOptions: {
            parserOptions: {
                projectService: false,
                project: './tsconfig.lint.json',
                tsconfigRootDir: import.meta.dirname,
            },
        },
    },
    {
        // No license has been selected for this repository yet.
        files: ['package.json'],
        rules: {'package-json/require-license': 'off'},
    },
];

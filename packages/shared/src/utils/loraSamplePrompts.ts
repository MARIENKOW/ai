/**
 * Проверочные промпты по умолчанию для тестовых фото обучения: разные кадры
 * (портрет, в полный рост, сцена), чтобы по сетке было видно и лицо, и обобщение
 */
export const defaultSamplePrompts = (triggerWord: string): string[] => [
    `photo of ${triggerWord}, close-up portrait, soft natural light, neutral background`,
    `photo of ${triggerWord}, full body, standing on a city street, casual clothes, daylight`,
    `photo of ${triggerWord}, sitting in a cozy cafe, smiling, warm evening light`,
];

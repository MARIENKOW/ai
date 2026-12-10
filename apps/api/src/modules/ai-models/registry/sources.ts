/**
 * Откуда скачивать файлы весов (по имени файла в ComfyUI). Нужен скрипту установки
 * движков (проект ai-engines рядом с ai): он берёт список моделей из реестра и качает
 * файлы отсюда. Новый файл в реестре → строка здесь (иначе скрипт его пропустит
 * и попросит скопировать руками). Источники — из шаблонов ComfyUI и страниц моделей.
 *
 * - hf — репозиторий Hugging Face и путь внутри; имя на диске всегда из реестра
 *   (у lodestones файл называется lora_latest.safetensors — сохраним под нашим именем);
 * - civitai — id ВЕРСИИ модели на Civitai (в ссылке ?modelVersionId=…), качается по
 *   токену CIVITAI_TOKEN; null — id ещё не вписан;
 * - manual — файла нет в интернете, только копировать руками.
 */
export type WeightsSource =
    | { hf: string; path: string }
    | { civitai: number | null; page?: string }
    | { manual: string };

const hf = (repo: string, path: string): WeightsSource => ({ hf: repo, path });

export const WEIGHT_SOURCES: Record<string, WeightsSource> = {
    // ── Z-Image / Z-Image Turbo ──────────────────────────────────────────────
    "z_image_turbo-Q8_0.gguf": hf(
        "jayn7/Z-Image-Turbo-GGUF",
        "z_image_turbo-Q8_0.gguf",
    ),
    "z_image-Q8_0.gguf": hf("jayn7/Z-Image-GGUF", "z_image-Q8_0.gguf"),
    "Qwen3-4B-Q8_0.gguf": hf("Qwen/Qwen3-4B-GGUF", "Qwen3-4B-Q8_0.gguf"),
    "z_image_turbo_bf16.safetensors": hf(
        "Comfy-Org/z_image_turbo",
        "split_files/diffusion_models/z_image_turbo_bf16.safetensors",
    ),
    "z_image_turbo_int8_convrot.safetensors": hf(
        "Comfy-Org/z_image_turbo",
        "split_files/diffusion_models/z_image_turbo_int8_convrot.safetensors",
    ),
    "z_image_bf16.safetensors": hf(
        "Comfy-Org/z_image",
        "split_files/diffusion_models/z_image_bf16.safetensors",
    ),
    "z_image_int8_convrot.safetensors": hf(
        "Comfy-Org/z_image",
        "split_files/diffusion_models/z_image_int8_convrot.safetensors",
    ),
    "qwen_3_4b.safetensors": hf(
        "Comfy-Org/z_image_turbo",
        "split_files/text_encoders/qwen_3_4b.safetensors",
    ),
    "qwen_3_4b_fp8_mixed.safetensors": hf(
        "Comfy-Org/z_image_turbo",
        "split_files/text_encoders/qwen_3_4b_fp8_mixed.safetensors",
    ),
    "ae.safetensors": hf(
        "Comfy-Org/z_image_turbo",
        "split_files/vae/ae.safetensors",
    ),

    // ── FLUX 3 Klein / FLUX.2 / общие FLUX.2 VAE ─────────────────────────────
    "flux3-image-klein-int8-convrot.safetensors": hf(
        "black-forest-labs/flux-3-image-klein-comfy",
        "diffusion_models/flux3-image-klein-int8-convrot.safetensors",
    ),
    "flux3-image-klein-bf16.safetensors": hf(
        "black-forest-labs/flux-3-image-klein-comfy",
        "diffusion_models/flux3-image-klein-bf16.safetensors",
    ),
    "qwen3.5_9b_flux3_prompt_upsampler_int8_convrot.safetensors": hf(
        "black-forest-labs/flux-3-image-klein-comfy",
        "text_encoders/qwen3.5_9b_flux3_prompt_upsampler_int8_convrot.safetensors",
    ),
    "qwen3vl_4b_int8_convrot.safetensors": hf(
        "Comfy-Org/Fibo-2.0",
        "text_encoders/qwen3vl_4b_int8_convrot.safetensors",
    ),
    "qwen3vl_4b_bf16.safetensors": hf(
        "Comfy-Org/Fibo-2.0",
        "text_encoders/qwen3vl_4b_bf16.safetensors",
    ),
    "flux2-vae.safetensors": hf(
        "Comfy-Org/Fibo-2.0",
        "vae/flux2-vae.safetensors",
    ),
    "flux2_dev_fp8mixed.safetensors": hf(
        "Comfy-Org/flux2-dev",
        "split_files/diffusion_models/flux2_dev_fp8mixed.safetensors",
    ),
    "mistral_3_small_flux2_fp8.safetensors": hf(
        "Comfy-Org/flux2-dev",
        "split_files/text_encoders/mistral_3_small_flux2_fp8.safetensors",
    ),

    // ── Fibo 2.0 ─────────────────────────────────────────────────────────────
    "fibo2_edit_turbo_int8_convrot.safetensors": hf(
        "Comfy-Org/Fibo-2.0",
        "diffusion_models/fibo2_edit_turbo_int8_convrot.safetensors",
    ),
    "fibo2_edit_turbo_bf16.safetensors": hf(
        "Comfy-Org/Fibo-2.0",
        "diffusion_models/fibo2_edit_turbo_bf16.safetensors",
    ),
    "fibo2_dev_int8_convrot.safetensors": hf(
        "Comfy-Org/Fibo-2.0",
        "diffusion_models/fibo2_dev_int8_convrot.safetensors",
    ),
    "fibo2_dev_bf16.safetensors": hf(
        "Comfy-Org/Fibo-2.0",
        "diffusion_models/fibo2_dev_bf16.safetensors",
    ),

    // ── Qwen-Image 2.1 / Turbo ───────────────────────────────────────────────
    "qwen_image_2.1_bf16.safetensors": hf(
        "Comfy-Org/Qwen-Image-2.1",
        "diffusion_models/qwen_image_2.1_bf16.safetensors",
    ),
    "qwen_image_2.1_int8_convrot.safetensors": hf(
        "Comfy-Org/Qwen-Image-2.1",
        "diffusion_models/qwen_image_2.1_int8_convrot.safetensors",
    ),
    "qwen_image_2.1_turbo_bf16.safetensors": hf(
        "Comfy-Org/Qwen-Image-2.1",
        "diffusion_models/qwen_image_2.1_turbo_bf16.safetensors",
    ),
    "qwen_image_2.1_turbo_int8_convrot.safetensors": hf(
        "Comfy-Org/Qwen-Image-2.1",
        "diffusion_models/qwen_image_2.1_turbo_int8_convrot.safetensors",
    ),
    "qwen3vl_8b_bf16.safetensors": hf(
        "Comfy-Org/Qwen-Image-2.1",
        "text_encoders/qwen3vl_8b_bf16.safetensors",
    ),
    "qwen3vl_8b_int8_convrot.safetensors": hf(
        "Comfy-Org/Qwen-Image-2.1",
        "text_encoders/qwen3vl_8b_int8_convrot.safetensors",
    ),
    "qwen_image_2.1_vae_bf16.safetensors": hf(
        "Comfy-Org/Qwen-Image-2.1",
        "vae/qwen_image_2.1_vae_bf16.safetensors",
    ),
    "qwen3.5_9b_qwen_image_2.1_pe_t2i.int8_convrot.safetensors": hf(
        "Comfy-Org/Qwen-Image-2.1",
        "text_encoders/qwen3.5_9b_qwen_image_2.1_pe_t2i.int8_convrot.safetensors",
    ),
    "qwen3.5_9b_qwen_image_2.1_pe_i2i.int8_convrot.safetensors": hf(
        "Comfy-Org/Qwen-Image-2.1",
        "text_encoders/qwen3.5_9b_qwen_image_2.1_pe_i2i.int8_convrot.safetensors",
    ),

    // ── MOSS Image ───────────────────────────────────────────────────────────
    "moss_image_sft_int8_convrot.safetensors": hf(
        "Comfy-Org/MOSS-Image",
        "diffusion_models/moss_image_sft_int8_convrot.safetensors",
    ),
    "moss_image_sft_bf16.safetensors": hf(
        "Comfy-Org/MOSS-Image",
        "diffusion_models/moss_image_sft_bf16.safetensors",
    ),
    "qwen3.5_9b_int8_convrot.safetensors": hf(
        "Comfy-Org/MOSS-Image",
        "text_encoders/qwen3.5_9b_int8_convrot.safetensors",
    ),
    "qwen3.5_9b_bf16.safetensors": hf(
        "Comfy-Org/MOSS-Image",
        "text_encoders/qwen3.5_9b_bf16.safetensors",
    ),
    "flux2-vae_small.safetensors": hf(
        "Comfy-Org/MOSS-Image",
        "vae/flux2-vae_small.safetensors",
    ),
    "moss_image_sft_8step_dmd_lora_latest.safetensors": hf(
        "lodestones/MOSS-Image-SFT-8-steps-dmd",
        "lora_latest.safetensors",
    ),
    // Civitai: впишите id версии (страница модели → ?modelVersionId=…)
    "Jib_Mix_Moss_V3_B_00001-int8_convrot.safetensors": {
        civitai: null,
        page: "Civitai: Jib Mix Moss V3 (int8)",
    },
    "amateursnapshot_moss.safetensors": {
        civitai: null,
        page: "Civitai: amateursnapshot (MOSS)",
    },
    "moss_realistic_candid_lora.safetensors": {
        civitai: null,
        page: "Civitai: moss realistic candid",
    },

    // ── Krea 2 ───────────────────────────────────────────────────────────────
    "krea2_raw_bf16.safetensors": hf(
        "Comfy-Org/Krea-2",
        "diffusion_models/krea2_raw_bf16.safetensors",
    ),
    "gonzaLomoKrea2_v40_fp8.safetensors": {
        civitai: null,
        page: "Civitai: GonzaLomo Krea 2 v4.0 (fp8)",
    },
    "BSS_DesireX4_Amateur_INT8_ConvRot.safetensors": {
        civitai: null,
        page: "Civitai: [BSS] DesireX4 Amateur (Krea 2)",
    },
    "krea2_turbo_int8_convrot.safetensors": hf(
        "Comfy-Org/Krea-2",
        "diffusion_models/krea2_turbo_int8_convrot.safetensors",
    ),
    "krea2_turbo_bf16.safetensors": hf(
        "Comfy-Org/Krea-2",
        "diffusion_models/krea2_turbo_bf16.safetensors",
    ),
    "krea2_turbo_fp8_scaled.safetensors": hf(
        "Comfy-Org/Krea-2",
        "diffusion_models/krea2_turbo_fp8_scaled.safetensors",
    ),
    "qwen3vl_4b_fp8_scaled.safetensors": hf(
        "Comfy-Org/Krea-2",
        "text_encoders/qwen3vl_4b_fp8_scaled.safetensors",
    ),
    "qwen_image_vae.safetensors": hf(
        "Comfy-Org/Krea-2",
        "vae/qwen_image_vae.safetensors",
    ),

    // ── MiniMax H3-Image ─────────────────────────────────────────────────────
    "minimax_h3_image_pruned_int8_convrot.safetensors": hf(
        "Comfy-Org/MiniMax-H3-Image",
        "diffusion_models/minimax_h3_image_pruned_int8_convrot.safetensors",
    ),
    "minimax_h3_image_vae_fp16.safetensors": hf(
        "Comfy-Org/MiniMax-H3-Image",
        "vae/minimax_h3_image_vae_fp16.safetensors",
    ),
    "qwen3vl_32b_minimax_h3_int8_convrot.safetensors": hf(
        "Comfy-Org/MiniMax-H3",
        "text_encoders/qwen3vl_32b_minimax_h3_int8_convrot.safetensors",
    ),
    "qwen3.5_9b_w4a8_gptq.safetensors": hf(
        "Comfy-Org/Qwen3.5",
        "text_encoders/qwen3.5_9b_w4a8_gptq.safetensors",
    ),
};

/** Папка на диске ComfyUI для папки реестра (GGUF ComfyUI показывает отдельным списком) */
export const WEIGHTS_DIR: Record<string, string> = {
    diffusion_models: "diffusion_models",
    text_encoders: "text_encoders",
    vae: "vae",
    loras: "loras",
    unet_gguf: "diffusion_models",
    clip_gguf: "text_encoders",
};

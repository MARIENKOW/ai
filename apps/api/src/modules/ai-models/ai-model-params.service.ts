import {
    ConflictException,
    Injectable,
    NotFoundException,
} from "@nestjs/common";
import { I18nService } from "nestjs-i18n";
import { ValidationException } from "@/common/exception/validation.exception";
import { Prisma } from "@/generated/prisma";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { AiModelsService } from "@/modules/ai-models/ai-models.service";
import { getModel } from "@/modules/ai-models/registry";
import { ModelDefinition } from "@/modules/ai-models/registry/types";
import {
    configForCapability,
    settingAppliesTo,
    FullSettingDef,
    isValidSettingValue,
    settingDefs,
} from "@/modules/ai-models/registry/workflow";
import {
    AiCapability,
    AiModelConfig,
    AiModelParamDto,
    AiModelParamsDto,
    AiModelSettingKey,
    AiModelSettingValue,
    isTrainingSettingKey,
    settingUsesFiles,
} from "@myorg/shared/dto";
import {
    UpdateAiModelParamsDtoOutput,
    UpdateMyAiModelParamsDtoOutput,
} from "@myorg/shared/form";
import { MessageKeyType, MessageStructure } from "@myorg/shared/i18n";

/** «По умолчанию» и замок одной настройки (уровень SUPERADMIN поверх реестра) */
interface GlobalParam {
    def: FullSettingDef;
    defaultValue: AiModelSettingValue;
    defaultCustom: boolean;
    defaultInvalid: boolean;
    locked: boolean;
    lockCustom: boolean;
}

/** Чем снимок задачи отличается от того, что разрешено сейчас */
export interface ConfigChange {
    key: AiModelSettingKey;
    was: AiModelSettingValue;
    now: AiModelSettingValue;
}

/**
 * Значения настроек моделей по уровням: реестр → «по умолчанию» SUPERADMIN (+ замки) →
 * личные значения админа. Для запуска: замкнуто — «по умолчанию»; иначе личное, если
 * подходит под границы реестра; иначе «по умолчанию». Сохранённое, но неподходящее
 * (вне новых границ после обновления, закрытое) не удаляется — просто не используется.
 */
@Injectable()
export class AiModelParamsService {
    constructor(
        private prisma: PrismaService,
        private i18n: I18nService<MessageStructure>,
        private aiModels: AiModelsService,
    ) {}

    // ── Чтение ────────────────────────────────────────────────────────────────

    /**
     * Все уровни значений модели для этого админа (страницы настроек). Настройки — у версии
     * весов weightsId (у каждой свои значения и границы); нет — у выбранной этим админом
     */
    async get(
        modelId: string,
        adminId: string,
        weightsId?: string,
    ): Promise<AiModelParamsDto> {
        const model = this.findModel(modelId);
        const target =
            this.knownWeights(model, weightsId) ??
            (await this.myWeights(model, adminId));
        const [{ params, version }, mine] = await Promise.all([
            this.global(model, target),
            this.mine(model.id, adminId, target),
        ]);
        return {
            modelId: model.id,
            version,
            weightsId: target,
            params: params.map((p) => this.toDto(p, mine)),
        };
    }

    /**
     * Что пойдёт в запуск у этого админа — снимок для задачи. С capability — только
     * настройки этого действия (генерация без настроек обучения и наоборот)
     */
    async effective(
        modelId: string,
        adminId: string,
        capability?: AiCapability,
        /** Версия весов на этот запуск (выбрана в «Настроить»); нет — моя выбранная */
        weightsId?: string,
    ): Promise<AiModelConfig> {
        const { params, weightsId: used } = await this.get(
            modelId,
            adminId,
            weightsId,
        );
        const config: AiModelConfig = Object.fromEntries(
            params.map((p) => [p.key, p.value]),
        );
        // Выбор версии на этот запуск — в снимок (у моделей с одной версией weights нет)
        if (config.weights !== undefined) config.weights = used;
        return capability
            ? configForCapability(this.findModel(modelId), config, capability)
            : config;
    }

    /**
     * Снимок для запуска с «Настроить» в форме: личные значения действия + изменения на этот
     * запуск. Изменения проверяются как личные: известная настройка этого действия, в границах,
     * не закрыта суперадмином (или равна «по умолчанию»), файлы для включённого скачаны.
     * Ошибки — полями settings.<ключ>.
     */
    async effectiveWith(
        modelId: string,
        adminId: string,
        capability: AiCapability,
        overrides?: AiModelConfig,
    ): Promise<AiModelConfig> {
        const model = this.findModel(modelId);
        // Сменили версию весов в «Настроить» — настройки этой версии (свои значения и границы)
        const weightsId =
            typeof overrides?.weights === "string" &&
            this.knownWeights(model, overrides.weights)
                ? overrides.weights
                : undefined;
        const base = await this.effective(
            modelId,
            adminId,
            capability,
            weightsId,
        );
        if (!overrides || Object.keys(overrides).length === 0) return base;
        const target = weightsId ?? this.weightsOfConfig(model, base);
        this.validate(this.defsByKey(model, target), overrides, "settings");

        const { params } = await this.global(model, target);
        const errors: Record<string, MessageKeyType[]> = {};
        for (const [key, value] of Object.entries(overrides)) {
            const p = params.find((x) => x.def.key === key);
            if (!p) continue;
            if (!settingAppliesTo(model, p.def.key).includes(capability)) {
                errors[`settings.${key}`] = ["form.aiParams.unknown"];
            } else if (p.locked && value !== p.defaultValue) {
                errors[`settings.${key}`] = ["form.aiParams.locked"];
            }
        }
        if (Object.keys(errors).length) {
            throw new ValidationException<Record<string, unknown>>({
                fields: errors,
            });
        }
        await this.assertFilesReady(model, overrides, "settings");
        return { ...base, ...overrides };
    }

    /** Только «по умолчанию» (без личных) — для старых задач без снимка */
    async defaults(modelId: string): Promise<AiModelConfig> {
        const model = this.findModel(modelId);
        const { params } = await this.global(
            model,
            await this.defaultWeights(model),
        );
        return Object.fromEntries(
            params.map((p) => [p.def.key, p.defaultValue]),
        );
    }

    /**
     * Сверка снимка задачи с тем, что разрешено сейчас (для «Повторить» / «Доделать»):
     * значение вне границ или закрыто и отличается от «по умолчанию» — изменение.
     * Ключи, которых нет в снимке, не проверяются (их возьмут из «по умолчанию»).
     */
    async diff(
        modelId: string,
        snapshot: AiModelConfig,
    ): Promise<ConfigChange[]> {
        const model = this.findModel(modelId);
        const target =
            this.knownWeights(
                model,
                typeof snapshot.weights === "string"
                    ? snapshot.weights
                    : undefined,
            ) ?? (await this.defaultWeights(model));
        const { params } = await this.global(model, target);
        const changes: ConfigChange[] = [];
        for (const p of params) {
            const was = snapshot[p.def.key];
            if (was === undefined) continue;
            const allowed =
                isValidSettingValue(p.def, was) &&
                (!p.locked || was === p.defaultValue);
            if (!allowed) {
                changes.push({ key: p.def.key, was, now: p.defaultValue });
            }
        }
        return changes;
    }

    /** Название настройки на языке запроса — для текстов ошибок */
    settingLabel(key: AiModelSettingKey): string {
        return this.i18n.t(
            `pages.admin.aiModels.settings.${key}.label` as never,
        );
    }

    /** «Шаги: было 30, сейчас 16; Версия весов: было BF16 (полная), сейчас GGUF Q8 (сжатая)» */
    formatChanges(modelId: string, changes: ConfigChange[]): string {
        const model = this.findModel(modelId);
        const show = (key: AiModelSettingKey, value: AiModelSettingValue) => {
            if (key === "weights") {
                return (
                    model.weights.find((w) => w.id === value)?.label ??
                    String(value)
                );
            }
            if (typeof value === "boolean") {
                return this.i18n.t(
                    value
                        ? "tasks.settingsChange.on"
                        : "tasks.settingsChange.off",
                );
            }
            return String(value);
        };
        return changes
            .map((c) =>
                this.i18n.t("tasks.settingsChange.item", {
                    args: {
                        label: this.i18n.t(
                            `pages.admin.aiModels.settings.${c.key}.label` as never,
                        ),
                        was: show(c.key, c.was),
                        now: show(c.key, c.now),
                    },
                }),
            )
            .join("; ");
    }

    // ── Запись ────────────────────────────────────────────────────────────────

    /**
     * SUPERADMIN: «по умолчанию» и замки. Не переданные ключи не меняются; null — как в реестре.
     * version — от последнего чтения: изменили в другом окне — 409
     */
    async setDefaults(
        modelId: string,
        adminId: string,
        { values, locks, version, weightsId }: UpdateAiModelParamsDtoOutput,
    ): Promise<AiModelParamsDto> {
        const model = this.findModel(modelId);
        // Чьи настройки правим: версии со страницы (выбор версии — общий для модели)
        const target =
            this.knownWeights(model, weightsId) ??
            (await this.defaultWeights(model));
        const defs = this.defsByKey(model, target);
        this.validate(defs, values, "values");
        await this.assertFilesReady(model, values, "values");
        const lockErrors: Record<string, MessageKeyType[]> = {};
        for (const key of Object.keys(locks)) {
            if (!defs.has(key as AiModelSettingKey)) {
                lockErrors[`locks.${key}`] = ["form.aiParams.unknown"];
            }
        }
        if (Object.keys(lockErrors).length) {
            throw new ValidationException<Record<string, unknown>>({
                fields: lockErrors,
            });
        }

        const keys = [
            ...new Set([...Object.keys(values), ...Object.keys(locks)]),
        ] as AiModelSettingKey[];

        await this.prisma.$transaction(async (tx) => {
            const setting = await tx.aiModelSetting.findUnique({
                where: { modelId: model.id },
            });
            if ((setting?.paramsVersion ?? 0) !== version) {
                throw new ConflictException("aiModels.paramsConflict");
            }
            if (setting) {
                const { count } = await tx.aiModelSetting.updateMany({
                    where: { modelId: model.id, paramsVersion: version },
                    data: { paramsVersion: { increment: 1 } },
                });
                if (count === 0) {
                    throw new ConflictException("aiModels.paramsConflict");
                }
            } else {
                await tx.aiModelSetting.create({
                    data: { modelId: model.id, paramsVersion: 1 },
                });
            }

            const scopeOf = (key: string) =>
                modelScoped(key) ? model.id : scopeKey(model.id, target);
            const rows = await tx.aiModelParam.findMany({
                where: {
                    modelId: { in: [model.id, scopeKey(model.id, target)] },
                    key: { in: keys },
                },
            });
            for (const key of keys) {
                const scope = scopeOf(key);
                const row = rows.find(
                    (r) => r.key === key && r.modelId === scope,
                );
                const value =
                    key in values
                        ? (values[key] ?? null)
                        : ((row?.value as AiModelSettingValue | null) ?? null);
                const locked =
                    key in locks ? (locks[key] ?? null) : (row?.locked ?? null);
                if (value === null && locked === null) {
                    await tx.aiModelParam.deleteMany({
                        where: { modelId: scope, key },
                    });
                    // Старое общее значение (до настроек по версиям) больше не подставляется
                    if (scope !== model.id) {
                        await tx.aiModelParam.deleteMany({
                            where: { modelId: model.id, key },
                        });
                    }
                    continue;
                }
                const data = {
                    value: value === null ? Prisma.DbNull : value,
                    locked,
                };
                await tx.aiModelParam.upsert({
                    where: { modelId_key: { modelId: scope, key } },
                    create: { modelId: scope, key, ...data },
                    update: data,
                });
            }
        });

        return this.get(model.id, adminId, target);
    }

    /** Админ: личные значения. null — сбросить к «по умолчанию»; закрытые менять нельзя */
    async setMine(
        modelId: string,
        adminId: string,
        { values, weightsId }: UpdateMyAiModelParamsDtoOutput,
    ): Promise<AiModelParamsDto> {
        const model = this.findModel(modelId);
        const target =
            this.knownWeights(model, weightsId) ??
            (await this.myWeights(model, adminId));
        const defs = this.defsByKey(model, target);
        this.validate(defs, values, "values");
        await this.assertFilesReady(model, values, "values");

        const { params } = await this.global(model, target);
        const lockedErrors: Record<string, MessageKeyType[]> = {};
        for (const [key, value] of Object.entries(values)) {
            const p = params.find((x) => x.def.key === key);
            if (value !== null && p?.locked) {
                lockedErrors[`values.${key}`] = ["form.aiParams.locked"];
            }
        }
        if (Object.keys(lockedErrors).length) {
            throw new ValidationException<Record<string, unknown>>({
                fields: lockedErrors,
            });
        }

        const scopeOf = (key: string) =>
            modelScoped(key) ? model.id : scopeKey(model.id, target);
        await this.prisma.$transaction(
            Object.entries(values).flatMap(
                ([key, value]): Prisma.PrismaPromise<unknown>[] =>
                    value === null
                        ? [
                              this.prisma.aiModelAdminParam.deleteMany({
                                  where: {
                                      adminId,
                                      modelId: scopeOf(key),
                                      key,
                                  },
                              }),
                              // Старое общее значение (до настроек по версиям) тоже сбрасываем
                              ...(modelScoped(key)
                                  ? []
                                  : [
                                        this.prisma.aiModelAdminParam.deleteMany(
                                            {
                                                where: {
                                                    adminId,
                                                    modelId: model.id,
                                                    key,
                                                },
                                            },
                                        ),
                                    ]),
                          ]
                        : [
                              this.prisma.aiModelAdminParam.upsert({
                                  where: {
                                      adminId_modelId_key: {
                                          adminId,
                                          modelId: scopeOf(key),
                                          key,
                                      },
                                  },
                                  create: {
                                      adminId,
                                      modelId: scopeOf(key),
                                      key,
                                      value,
                                  },
                                  update: { value },
                              }),
                          ],
            ),
        );

        // Сменили версию — дальше её настройки
        const next =
            typeof values.weights === "string" ? values.weights : target;
        return this.get(model.id, adminId, next);
    }

    // ── Private ───────────────────────────────────────────────────────────────

    private findModel(id: string): ModelDefinition {
        const model = getModel(id);
        if (!model) throw new NotFoundException();
        return model;
    }

    /**
     * Выбрать можно только скачанную версию весов, включить настройку с файлами (расширитель
     * промпта) — только если они скачаны. ComfyUI не ответил / файлы не описаны — проверить
     * нельзя, выбор открыт (запуск всё равно проверит перед стартом)
     */
    private async assertFilesReady(
        model: ModelDefinition,
        values: Partial<Record<AiModelSettingKey, AiModelSettingValue | null>>,
        /** Префикс полей ошибок: values (страница настроек) / settings (форма запуска) */
        field: string,
    ): Promise<void> {
        const errors: Record<string, MessageKeyType[]> = {};
        if (typeof values.weights === "string") {
            const variant = model.weights.find((w) => w.id === values.weights);
            if (
                variant &&
                (await this.aiModels.weightsDownloaded(variant)) === false
            ) {
                errors[`${field}.weights`] = ["form.aiParams.notDownloaded"];
            }
        }
        for (const def of model.settings ?? []) {
            // Включённым (переключатель / сила LoRA > 0) нужны файлы
            if (
                !settingUsesFiles(values[def.key]) ||
                !def.requiresFiles?.length
            )
                continue;
            if (
                (await this.aiModels.filesDownloaded(def.requiresFiles)) ===
                false
            ) {
                errors[`${field}.${def.key}`] = ["form.aiParams.filesMissing"];
            }
        }
        if (Object.keys(errors).length) {
            throw new ValidationException<Record<string, unknown>>({
                fields: errors,
            });
        }
    }

    private defsByKey(model: ModelDefinition, weightsId?: string) {
        return new Map(settingDefs(model, weightsId).map((d) => [d.key, d]));
    }

    /** Есть ли такая версия весов у модели (из реестра или добавленная на сайте) */
    private knownWeights(
        model: ModelDefinition,
        weightsId: string | undefined,
    ): string | undefined {
        return weightsId && model.weights.some((w) => w.id === weightsId)
            ? weightsId
            : undefined;
    }

    /** Версия весов из снимка значений (или по умолчанию в реестре) */
    private weightsOfConfig(
        model: ModelDefinition,
        config: AiModelConfig,
    ): string {
        return (
            this.knownWeights(
                model,
                typeof config.weights === "string" ? config.weights : undefined,
            ) ??
            model.weights[0]?.id ??
            ""
        );
    }

    /** Версия «по умолчанию» SUPERADMIN (с учётом реестра) */
    private async defaultWeights(model: ModelDefinition): Promise<string> {
        if (model.weights.length < 2) return model.weights[0]?.id ?? "";
        const row = await this.prisma.aiModelParam.findUnique({
            where: { modelId_key: { modelId: model.id, key: "weights" } },
        });
        return (
            this.knownWeights(
                model,
                typeof row?.value === "string" ? row.value : undefined,
            ) ??
            model.weights[0]?.id ??
            ""
        );
    }

    /** Версия, которую выбрал этот админ (закрыто — «по умолчанию»; нет такой — тоже) */
    private async myWeights(
        model: ModelDefinition,
        adminId: string,
    ): Promise<string> {
        const fallback = await this.defaultWeights(model);
        if (model.weights.length < 2) return fallback;
        const [globalRow, mineRow] = await Promise.all([
            this.prisma.aiModelParam.findUnique({
                where: { modelId_key: { modelId: model.id, key: "weights" } },
            }),
            this.prisma.aiModelAdminParam.findUnique({
                where: {
                    adminId_modelId_key: {
                        adminId,
                        modelId: model.id,
                        key: "weights",
                    },
                },
            }),
        ]);
        const locked = globalRow?.locked ?? true; // версия весов закрыта по умолчанию
        if (locked) return fallback;
        return (
            this.knownWeights(
                model,
                typeof mineRow?.value === "string" ? mineRow.value : undefined,
            ) ?? fallback
        );
    }

    /** Каждое не-null значение — известная настройка этой модели и в её границах */
    private validate(
        defs: Map<AiModelSettingKey, FullSettingDef>,
        values: Partial<Record<AiModelSettingKey, AiModelSettingValue | null>>,
        field: string,
    ): void {
        const errors: Record<string, MessageKeyType[]> = {};
        for (const [key, value] of Object.entries(values)) {
            const def = defs.get(key as AiModelSettingKey);
            if (!def) errors[`${field}.${key}`] = ["form.aiParams.unknown"];
            else if (value !== null && !isValidSettingValue(def, value)) {
                errors[`${field}.${key}`] = ["form.aiParams.invalid"];
            }
        }
        if (Object.keys(errors).length) {
            throw new ValidationException<Record<string, unknown>>({
                fields: errors,
            });
        }
    }

    /** Уровень SUPERADMIN поверх реестра для всех настроек модели */
    private async global(
        model: ModelDefinition,
        /** Чьи настройки: версия весов (свои значения, границы и строки в БД) */
        weightsId: string,
    ): Promise<{ params: GlobalParam[]; version: number }> {
        const scope = scopeKey(model.id, weightsId);
        const [all, setting] = await Promise.all([
            this.prisma.aiModelParam.findMany({
                where: { modelId: { in: [model.id, scope] } },
            }),
            this.prisma.aiModelSetting.findUnique({
                where: { modelId: model.id },
                select: { paramsVersion: true },
            }),
        ]);
        // Выбор версии — общий для модели; остальное — у версии, иначе старое общее значение
        const rows = pickScoped(all, model.id, scope);
        const params = settingDefs(model, weightsId).map((def): GlobalParam => {
            const row = rows.get(def.key);
            const stored = row?.value ?? null;
            const valid = stored !== null && isValidSettingValue(def, stored);
            return {
                def,
                defaultValue: valid ? stored : def.default,
                defaultCustom: valid,
                defaultInvalid: stored !== null && !valid,
                locked: row?.locked ?? !!def.lockedByDefault,
                lockCustom: row?.locked !== null && row?.locked !== undefined,
            };
        });
        return { params, version: setting?.paramsVersion ?? 0 };
    }

    private async mine(
        modelId: string,
        adminId: string,
        weightsId: string,
    ): Promise<Map<string, unknown>> {
        const scope = scopeKey(modelId, weightsId);
        const all = await this.prisma.aiModelAdminParam.findMany({
            where: { modelId: { in: [modelId, scope] }, adminId },
        });
        const rows = pickScoped(all, modelId, scope);
        return new Map([...rows].map(([key, r]) => [key, r.value]));
    }

    private toDto(p: GlobalParam, mine: Map<string, unknown>): AiModelParamDto {
        const stored = mine.get(p.def.key);
        const has = stored !== undefined && stored !== null;
        const valid = has && isValidSettingValue(p.def, stored);
        const ignored = !has
            ? null
            : p.locked
              ? "locked"
              : !valid
                ? "invalid"
                : null;
        return {
            key: p.def.key,
            registryValue: p.def.default,
            defaultValue: p.defaultValue,
            defaultCustom: p.defaultCustom,
            defaultInvalid: p.defaultInvalid,
            locked: p.locked,
            lockCustom: p.lockCustom,
            mineValue: has ? (stored as AiModelSettingValue) : null,
            mineIgnored: ignored,
            value:
                has && !ignored
                    ? (stored as AiModelSettingValue)
                    : p.defaultValue,
        };
    }
}

/**
 * Общие для модели настройки (не у версии весов): выбор версии и обучение LoRA —
 * обучение всегда идёт на своих весах, от выбранной для генерации версии не зависит
 */
export const modelScoped = (key: string): boolean =>
    key === "weights" || isTrainingSettingKey(key);

/** Где хранятся настройки версии весов: «модель@версия» (выбор версии — у модели) */
export const scopeKey = (modelId: string, weightsId: string): string =>
    `${modelId}@${weightsId}`;

/**
 * Строки настроек по ключу: weights — уровня модели; остальные — версии весов, а если у
 * версии нет — старое общее значение модели (сохранённое до настроек по версиям)
 */
function pickScoped<T extends { modelId: string; key: string }>(
    rows: T[],
    modelId: string,
    scope: string,
): Map<string, T> {
    const map = new Map<string, T>();
    for (const r of rows) {
        if (modelScoped(r.key)) {
            if (r.modelId === modelId) map.set(r.key, r);
            continue;
        }
        if (r.modelId === scope) map.set(r.key, r);
        else if (!map.has(r.key)) map.set(r.key, r);
    }
    return map;
}

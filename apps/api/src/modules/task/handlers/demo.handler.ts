import { Injectable } from "@nestjs/common";
import { DemoTaskParams, DemoTaskParamsSchema } from "@myorg/shared/form";
import {
    sleep,
    TaskContext,
    TaskError,
    TaskHandler,
} from "@/modules/task/task.types";

const STEPS = 20;

/**
 * «Демо» — проверка системы задач без GPU: прогресс по шагам, отмена, ошибка по флагу.
 * Остаётся и после ComfyUI: если что-то сломалось, сначала проверить задачи «Демо».
 */
@Injectable()
export class DemoTaskHandler implements TaskHandler<
    DemoTaskParams,
    { steps: number }
> {
    readonly type = "DEMO" as const;
    readonly paramsSchema = DemoTaskParamsSchema;

    async run({ params, signal, progress }: TaskContext<DemoTaskParams>) {
        const stepMs = (params.durationSec * 1000) / STEPS;
        progress({ progress: 0, stage: "tasks.stage.preparing" });
        await sleep(Math.min(1000, stepMs), signal);

        for (let step = 1; step <= STEPS; step++) {
            await sleep(stepMs, signal);
            if (params.fail && step === STEPS / 2) {
                throw new TaskError("tasks.error.demoFail");
            }
            progress({
                progress: Math.round((step / STEPS) * 100),
                stage: "tasks.stage.step",
                stageParams: { current: step, total: STEPS },
            });
        }
        return { steps: STEPS };
    }
}

import { Module } from "@nestjs/common";
import { ComfyUiService } from "@/infrastructure/comfyui/comfyui.service";

@Module({
    providers: [ComfyUiService],
    exports: [ComfyUiService],
})
export class ComfyUiModule {}

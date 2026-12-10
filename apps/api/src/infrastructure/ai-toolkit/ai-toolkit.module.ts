import { Module } from "@nestjs/common";
import { AiToolkitService } from "@/infrastructure/ai-toolkit/ai-toolkit.service";

@Module({
    providers: [AiToolkitService],
    exports: [AiToolkitService],
})
export class AiToolkitModule {}

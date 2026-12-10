import { MenuItem, TextFieldProps } from "@mui/material";
import { MessageKeyType } from "@myorg/shared/i18n";
import { useTranslations } from "next-intl";
import { FieldValues, Path } from "react-hook-form";
import { StyledTextField } from "@/components/ui/StyledTextField";
import FieldControll from "@/components/wrappers/form/FieldControll";
import { useFormConfig } from "@/components/wrappers/form/FormConfigProvider";

export interface FormSelectOption {
    value: string;
    label: React.ReactNode;
    disabled?: boolean;
}

type FormSelectProps<T extends FieldValues> = {
    name: Path<T>;
    label: MessageKeyType;
    options: FormSelectOption[];
    /** Пункт «ничего не выбрано»: значение поля станет null */
    emptyOption?: React.ReactNode;
} & Omit<TextFieldProps, "select" | "children">;

/** Выпадающий список для форм — по образцу FormTextField (MUI TextField select) */
export default function FormSelect<T extends FieldValues>({
    name,
    label,
    options,
    emptyOption,
    helperText,
    ...props
}: FormSelectProps<T>) {
    const t = useTranslations();
    const {
        fields: { variant },
    } = useFormConfig();

    return (
        <FieldControll name={name}>
            {({ field, fieldState: { error } }) => (
                <StyledTextField
                    select
                    variant={variant}
                    label={t(label as MessageKeyType)}
                    error={!!error}
                    {...props}
                    {...field}
                    value={field.value ?? ""}
                    onChange={(e) =>
                        field.onChange(
                            e.target.value === "" && emptyOption !== undefined
                                ? null
                                : e.target.value,
                        )
                    }
                    helperText={
                        error?.message
                            ? t(error.message as MessageKeyType)
                            : helperText
                    }
                >
                    {emptyOption !== undefined && (
                        <MenuItem value="">
                            <em>{emptyOption}</em>
                        </MenuItem>
                    )}
                    {options.map((o) => (
                        <MenuItem
                            key={o.value}
                            value={o.value}
                            disabled={o.disabled}
                        >
                            {o.label}
                        </MenuItem>
                    ))}
                </StyledTextField>
            )}
        </FieldControll>
    );
}

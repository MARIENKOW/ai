import {
    EMAIL_MAX_LENGTH,
    PASSWORD_MAX_LENGTH,
    PASSWORD_MIN_LENGTH,
    CHANGE_PASSWORD_OTP_LENGTH,
    AVATAR_CONFIG,
    BLOG_VIDEO_CONFIG,
    BLOG_IMAGE_CONFIG,
    BLOG_TITLE_MIN_LENGTH,
    BLOG_TITLE_MAX_LENGTH,
    BLOG_SUBTITLE_MAX_LENGTH,
    BLOG_SUBTITLE_MIN_LENGTH,
    BLOG_BODY_MAX_LENGTH,
    BLOG_BODY_MIN_LENGTH,
    INVITATION_NOTE_MAX_LENGTH,
    PERSONA_NAME_MAX_LENGTH,
    PERSONA_NOTE_MAX_LENGTH,
    APPEARANCE_TEXT_MAX,
    APPEARANCE_AGE_MIN,
    APPEARANCE_AGE_MAX,
    DATASET_CAPTION_MAX_LENGTH,
    DATASET_UPLOAD_MAX_FILES,
    GENERATE_MAX_COUNT,
    DATASET_IMAGE_MIN_SIDE,
    DATASET_IMAGE_CONFIG,
} from "../../form/constants";
import { formatBytes } from "../../utils/formatBytes";

export const ru = {
    form: {
        password: {
            min: `минимум ${PASSWORD_MIN_LENGTH} символов`,
            max: `максимум ${PASSWORD_MAX_LENGTH} символов`,
            invalid: `Неправильный пароль`,
            label: `Пароль`,
        },
        currentPassword: {
            min: `минимум ${PASSWORD_MIN_LENGTH} символов`,
            max: `максимум ${PASSWORD_MAX_LENGTH} символов`,
            invalid: `Неправильный пароль`,
            label: `Текущий Пароль`,
        },
        newPassword: {
            min: `минимум ${PASSWORD_MIN_LENGTH} символов`,
            max: `максимум ${PASSWORD_MAX_LENGTH} символов`,
            sameAsCurrent: "Новый пароль совпадает с текущим",
            label: `Новый пароль`,
        },
        code: {
            length: `Код должен содержать ${CHANGE_PASSWORD_OTP_LENGTH} цифр`,
            digits: "Только цифры",
            label: "Код подтверждения",
        },
        file: {
            avatar: {
                tooLarge: `Максимально допустимый размер файла: ${formatBytes(AVATAR_CONFIG.maxFileSizeBytes)}`,
            },
            blogVideo: {
                tooLarge: `Максимально допустимый размер файла: ${formatBytes(BLOG_VIDEO_CONFIG.maxFileSizeBytes)}`,
            },
            blogImage: {
                tooLarge: `Максимально допустимый размер файла: ${formatBytes(BLOG_IMAGE_CONFIG.maxFileSizeBytes)}`,
            },
            dataset: {
                tooLarge: `Максимально допустимый размер файла: ${formatBytes(DATASET_IMAGE_CONFIG.maxFileSizeBytes)}`,
                tooSmall: `Фото меньше ${DATASET_IMAGE_MIN_SIDE} px по короткой стороне`,
                tooMany: `За один раз можно загрузить до ${DATASET_UPLOAD_MAX_FILES} фото`,
            },
            unsupportedType: "Данный формат не поддерживается",
            unreadable: "Не удалось прочитать файл",
        },
        email: {
            max: `максимум ${EMAIL_MAX_LENGTH} символов`,
            invalid: `некорректный формат почты`,
            notFound: `почта не найдена`,
            unique: `email должен быть уникальным`,
            label: `Почта`,
        },
        rePassword: {
            label: `Пароль повторно`,
            same: "Пароли не совпадают",
            min: `минимум ${PASSWORD_MIN_LENGTH} символов`,
            max: `максимум ${PASSWORD_MAX_LENGTH} символов`,
        },
        dropzone: {
            dropActive: "Отпустите файл",
            dropIdle: "Перетащите файл или нажмите",
        },
        invitation: {
            note: {
                max: `максимум ${INVITATION_NOTE_MAX_LENGTH} символов`,
            },
        },
        generate: {
            loraUnavailable:
                "Эту LoRA сейчас нельзя выбрать: нет файла в ComfyUI, нет чекпоинта или она не подходит модели",
            lorasMax: "Слишком много LoRA за раз",
            promptRequired: "Опишите, что сгенерировать",
            countRange: `от 1 до ${GENERATE_MAX_COUNT}`,
            noModel: "Нет модели для генерации фото",
        },
        augment: {
            referencesRequired: "Выберите хотя бы одно фото",
            referencesMax: "Не больше 4 фото за раз",
            noModel:
                "Нет модели для «Дополнить» — включите FLUX 3 Image Klein или Fibo 2.0 Edit Turbo в «Базовых моделях»",
        },
        describe: {
            noModel:
                "Нет модели для описания фото — включите Florence-2 PromptGen в «Базовых моделях»",
        },
        dataset: {
            sameDataset: "Фото уже в этом наборе",
            caption: {
                max: `максимум ${DATASET_CAPTION_MAX_LENGTH} символов`,
            },
        },
        appearance: {
            textMax: `максимум ${APPEARANCE_TEXT_MAX} символов`,
            ageMin: `не младше ${APPEARANCE_AGE_MIN} лет`,
            ageMax: `не старше ${APPEARANCE_AGE_MAX} лет`,
        },
        modelLora: {
            tooLong: "Слишком длинно",
            strength: "Сила — от 0 до 2",
            url: "Нужна ссылка вида https://…",
            file: {
                invalid:
                    "Имя файла как в ComfyUI: «папка/файл.safetensors», без «..»",
                exists: "Эта LoRA уже добавлена для этой модели",
            },
        },
        lora: {
            triggerWord: {
                invalid:
                    "латиница, цифры и «_», от 3 до 32 символов, начинается с буквы",
            },
            baseModel: {
                unavailable:
                    "Базовая модель недоступна: выключена, не умеет обучение LoRA или не запускается на этом железе",
            },
            dataset: {
                notFound: "Набор не найден",
                tooFew: "Мало фото для обучения: нужно хотя бы {min}, в наборе {count}",
            },
            selectedStep: {
                notFound: "Такого чекпоинта нет",
            },
        },
        aiParams: {
            invalid: "Значение вне допустимых границ",
            locked: "Закрыто — менять нельзя",
            unknown: "У модели нет такой настройки",
            notDownloaded:
                "Эта версия весов не скачана в ComfyUI — сначала скачайте файлы",
            filesMissing:
                "Для этого нужны файлы, которых нет в ComfyUI — сначала скачайте их",
        },
        persona: {
            name: {
                max: `максимум ${PERSONA_NAME_MAX_LENGTH} символов`,
            },
            note: {
                max: `максимум ${PERSONA_NOTE_MAX_LENGTH} символов`,
            },
        },
        blog: {
            body: {
                min: `минимум ${BLOG_BODY_MIN_LENGTH} символов`,
                max: `максимум ${BLOG_BODY_MAX_LENGTH} символов`,
            },
            title: {
                label: "Заголовок",
                min: `минимум ${BLOG_TITLE_MIN_LENGTH} символов`,
                max: `максимум ${BLOG_TITLE_MAX_LENGTH} символов`,
            },
            subtitle: {
                label: "Подзаголовок",
                min: `минимум ${BLOG_SUBTITLE_MIN_LENGTH} символов`,
                max: `максимум ${BLOG_SUBTITLE_MAX_LENGTH} символов`,
            },
        },
        optional: `*необязательное поле`,
        required: "обязательное поле",
        submit: "Подтвердить",
    },
    pages: {
        main: {
            name: "Главная",
        },
        register: {
            name: "Регистрация",
            feedback: {
                success: {
                    registerSuccess: "Регистрация успешна!",
                    mailSend:
                        "Регистрация успешна!. Ссылка для активации была отправлена на почту. Время действия: {time}",
                },
            },
            login: "Уже есть аккаунт?",
        },
        login: {
            name: "Вход",
            feedback: {
                success: {
                    loginSuccess: "Авторизация успешна!",
                },
                errors: {
                    notActive: "Аккаунт не активирован.",
                    blocked: "Ваш аккаунт заблокирован.",
                    passwordNotFound: `Пароль не задано! Нажмите: "{btn}"`,
                    sendMail:
                        "Аккаунт не активирован. Отправьте письмо для активации",
                    expire: "Аккаунт не активирован. Время действия ссылки активации истекло. Отправьте новое письмо",
                    alreadySend:
                        "Аккаунт не активирован. Письмо для активации было отправлено на почту. Время действия: {time}",
                },
            },
            register: "Нет аккаунта?",
        },
        admin: {
            name: "Главная",
            blog: {
                create: {
                    name: "Создать",
                },
                name: "Блог",
                filter: {
                    short: {
                        all: "Все",
                        yes: "Короткие",
                        no: "Не короткие",
                        label: "Короткие",
                    },
                    important: {
                        all: "Все",
                        yes: "Важные",
                        no: "Не важные",
                        label: "Важные",
                    },
                    dateFrom: "Дата от",
                    dateTo: "Дата до",
                },
                actions: {
                    main: "Главный блог",
                    setMain: "Сделать главной",
                    unsetMain: "Снять с главной",
                    toggleImportant: "Отметить как важную",
                    toggleImportantActive: "Снять отметку «важная»",
                    toggleShort: "Отметить как короткую",
                    toggleShortActive: "Снять отметку «короткая»",
                },
                feedback: {
                    create: "Запись успешно создана",
                    update: "Запись успешно обновлена",
                    delete: "Запись успешно удалена",
                    deleteAll: "Все записи удалены",
                    setMain: "Блог назначен главным",
                    unsetMain: "Блог снят с главной",
                    setImportant: "Блог отмечен как важный",
                    unsetImportant: "Блог снят с важных",
                    setShort: "Блог помечен как короткий",
                    unsetShort: "Блог снят с коротких",
                    mediaImage: {
                        notFound:
                            "{count} изображений не найдено или уже удалены",
                        linkedToBlog:
                            "Изображение используется в блоге и не может быть удалено",
                        deleteAllSkipped:
                            "{count} изображений не удалено — используются в блогах",
                        deleteSuccess: "Изображение удалено",
                        deleteAllSuccess: "Все изображения удалены",
                    },
                    mediaVideo: {
                        notFound: "{count} видео не найдено или уже удалены",
                        linkedToBlog:
                            "Видео используется в блоге и не может быть удалено",
                        deleteAllSkipped:
                            "{count} видео не удалено — используются в блогах",
                        deleteSuccess: "Видео удалено",
                        deleteAllSuccess: "Все видео удалены",
                    },
                },
            },
            settings: {
                name: "Настройки",
                groups: {
                    account: "Аккаунт",
                    other: "Прочее",
                },
                profile: {
                    name: "Профиль",
                },
                password: {
                    name: "Пароль",
                    subtitle: "Потребуется подтверждение по email",
                },
                sessions: {
                    name: "Сессии",
                },
            },
            tasks: {
                card: {
                    created: "Создана {time}",
                    cancelling: "Отменяется…",
                },
                indicator: {
                    active: "Задач в работе: {count}",
                },
                feedback: {
                    cancelRequested: "Отмена запрошена",
                    retried: "Задача запущена заново",
                    resumed:
                        "Продолжаю — готовое остаётся, доделываю остальное",
                },
            },
            personas: {
                /** «Общая папка» над страницами персон: фото без персоны */
                sharedPhotos: {
                    title: "Общая папка",
                    empty:
                        "Пусто — перетащите сюда фото из набора, чтобы забрать их в другую персону",
                    dragHere: "Перетащите сюда — фото станут общими",
                    dropHere: "Отпустите — фото перенесутся в общую папку",
                    expand: "Развернуть",
                    collapse: "Свернуть",
                    moved: "Перенесено в общую папку: {count}",
                    openPhotosTab:
                        "Чтобы перенести в набор, откройте вкладку «Фото» персоны",
                },
                name: "Персоны",
                empty: "Персон пока нет",
                emptyHint:
                    "Персона — это персонаж: внешность, наборы фото и LoRA.",
                createFirst: "Создать первую",
                datasets: "Наборы: {count}",
                loras: "LoRA: {count}",
                copy: "копия",
                owner: "Админ: {email}",
                noNote: "Без заметки",
                photos: {
                    loras: {
                        title: "LoRA",
                        add: "Добавить LoRA",
                        none: "Без LoRA",
                        trained: "Обучена на сайте · {persona}",
                        shared: "Общая LoRA",
                        unknown: "LoRA не найдена",
                        remove: "Убрать",
                        strength: "Сила",
                        notForModel:
                            "Не подходит выбранной модели — уберите её или смените модель",
                        reason: {
                            noFile: "Файла нет в ComfyUI — пока выбрать нельзя",
                            noCheckpoint: "Ещё нет ни одного чекпоинта",
                        },
                    },
                    trainingBusy:
                        "Набор ждёт обучения LoRA — фото ещё не загружены в AI-Toolkit. Подождите пару минут или остановите обучение",
                    filter: {
                        all: "Все · {count}",
                        uploaded: "Загруженные · {count}",
                        generated: "Сгенерированные · {count}",
                        dragHint:
                            "С фильтром порядок не меняется — фото можно перетащить только на другой набор",
                    },
                    augment: {
                        title: "Дополнить",
                        button: "Дополнить",
                        buttonHint:
                            "Новые фото той же персоны по выбранным: другие позы, места, одежда",
                        tooMany:
                            "Для «Дополнить» выберите не больше {max} фото",
                        fromPhoto: "Дополнить по этому фото",
                        prompt: "Что сделать: новая сцена, поза, одежда",
                        promptHint:
                            "Например: «в полный рост в осеннем парке, в бежевом пальто, вечерний свет». Сайт сам добавит «та же персона, что на фото» и просьбу сохранить лицо и фигуру",
                        references: "По фото · {count}",
                        referencesHint:
                            "Лицо и фигура берутся отсюда. Размер нового фото — как у первого (выделено). Лучше всего: чёткое лицо крупно + фото в полный рост",
                        submit: "Дополнить",
                        started:
                            "«Дополнить» запущено — фото появятся в наборе по мере готовности",
                        noModels:
                            "Нет модели для «Дополнить». Включите FLUX 3 Image Klein или Fibo 2.0 Edit Turbo в «Базовых моделях».",
                        augmented: "Дополнено",
                        byPhotos: "По фото · {count}",
                    },
                    captionRun: {
                        button: "Подписать фото",
                        buttonHint:
                            "Подписи к фото набора для обучения — Florence-2, по одному фото",
                        selected: "Подписать",
                        title: "Подписать фото",
                        scopeMissing: "Только без подписи · {count}",
                        scopeAll: "Все фото · {count}",
                        scopeAllHint: "Существующие подписи будут заменены",
                        manualWarning:
                            "{count} подписей написаны или исправлены вручную — они тоже будут заменены",
                        nothing:
                            "У всех фото уже есть подпись. Выберите «Все фото», чтобы заменить их.",
                        mode: "Режим",
                        submit: "Подписать · {count}",
                        started:
                            "Подписи запущены — появятся на фото по мере готовности",
                        describing: "Подписываю это фото…",
                        trigger: {
                            busy: "Подписываю · {done} из {total}",
                            partial:
                                "Подписано {done} из {total} · есть ошибки",
                            done: "Подписано · {done}",
                            open: "Открыть подписи",
                        },
                        queue: {
                            title: "Подписи",
                            status: {
                                SUCCEEDED: "Готово · подписано {done}",
                                FAILED: "Ошибка · подписано {done} из {total}",
                                CANCELLED: "Отменено · подписано {done}",
                                INTERRUPTED:
                                    "Прервано · подписано {done} из {total}",
                            },
                        },
                        bar: {
                            progress: "Подписано {done} из {total}",
                        },
                    },
                    describe: {
                        title: "Описать фото",
                        modes: {
                            caption: "Подпись",
                            prompt: "Промпт",
                        },
                        modeHint: {
                            caption:
                                "Подробное описание обычными фразами — для подписи к фото и обучения персоны",
                            prompt: "Описание в стиле промпта (фразы + теги) — чтобы сгенерировать похожее фото",
                        },
                        run: "Описать",
                        again: "Описать заново",
                        running: "Описываю фото…",
                        firstRunHint:
                            "Первый раз после запуска ComfyUI модель загружается в память — это дольше, дальше быстро",
                        cancel: "Отменить",
                        result: "Описание · {mode}",
                        copy: "Скопировать",
                        copied: "Описание скопировано",
                        copyFailed: "Не удалось скопировать",
                        generate: "Сгенерировать по описанию",
                        saveCaption: "Сохранить как подпись",
                        sameAsCaption: "Это уже подпись фото",
                        overwriteTitle: "Заменить подпись фото?",
                        overwriteHint:
                            "У фото уже есть подпись — она будет заменена описанием.",
                        auto: "Автоподпись · {model}",
                        autoHint:
                            "Сделана автоматически ({mode}). Поправите и сохраните — станет обычной подписью.",
                    },
                    generate: {
                        trigger: {
                            busy: "Генерируется · {done} из {total}",
                            done: "Сгенерировано · {done}",
                            partial:
                                "Сгенерировано {done} из {total} · есть ошибки",
                            failedHint: "нажмите, чтобы посмотреть ошибку",
                            waiting: "ComfyUI не отвечает",
                            waitingHint:
                                "с {time} · проверка через {seconds} с",
                            waitingNow: "с {time} · проверяю…",
                            lost: "Связь с генерацией потеряна",
                            open: "Открыть генерацию",
                        },
                        queue: {
                            title: "Генерация",
                            photo: "Фото {n}",
                            skipped: "отменено",
                            missed: "не сделано",
                            dismiss: "Убрать из списка",
                            status: {
                                SUCCEEDED: "Готово · {done} фото",
                                FAILED: "Ошибка · сделано {done} из {total}",
                                CANCELLED: "Отменено · сделано {done}",
                                INTERRUPTED:
                                    "Прервано · сделано {done} из {total}",
                            },
                            withCancelled: "{status} · отменено {count}",
                            waiting: "ComfyUI не отвечает",
                            waitingHint:
                                "Ничего не потеряно: сайт сам проверяет ComfyUI и, как только он ответит, заберёт готовое и продолжит. Ждать можно сколько угодно — или прервать.",
                            probe: "Проверить сейчас",
                            probeFailed:
                                "ComfyUI пока не отвечает — попытки идут дальше",
                            probeOk: "ComfyUI ответил — продолжаю",
                            repeat: "Повторить",
                            repeatHint:
                                "Открыть генерацию с теми же настройками · {count} фото",
                            resuming: "Продолжаю после перезапуска сервера…",
                            retryMissing: "Доделать {count}",
                            resume: "Продолжить · {count}",
                            resumeHint:
                                "Эта же задача: готовые фото остаются, доделается {count}",
                        },
                        noWorker: {
                            title: "Нет работающего исполнителя задач",
                            short: "задачи ждут его запуска",
                            hint: "Процесс, который выполняет задачи, не запущен или упал. Задача не потеряна: как только он запустится, продолжит с того же места. Запустите сайт (pnpm dev) или контейнер worker.",
                            lastSeen: "Последний раз был на связи {time}",
                        },
                        lost: {
                            hint: "Исполнитель задач перестал отвечать (процесс упал) — сделанные фото сохранены, генерация продолжится с того же места.",
                            autoIn: "Продолжу сам через {seconds} с",
                            soon: "Продолжаю вот-вот…",
                            check: "Проверить сейчас",
                            checkIn: "Проверить через {seconds} с",
                            alive: "Генерация жива — просто долго отвечала",
                        },
                        tile: {
                            failed: "ошибка",
                            queued: "в очереди",
                            starting: "запуск…",
                            step: "шаг {step}/{steps}",
                            saving: "сохраняю…",
                            remove: "Отменить это фото",
                        },
                        bar: {
                            title: "Генерация",
                            queued: "ждёт очереди — сейчас выполняется другая задача",
                            queuedAhead: "в очереди · перед ней задач: {count}",
                            preparing: "подготовка…",
                            progress: "{done} из {total}",
                            eta: "осталось ≈ {time}",
                            cancelAll: "Отменить всё",
                            cancelTitle: "Остановить генерацию?",
                            cancelHint:
                                "Готовые фото останутся в наборе, остальные делаться не будут.",
                        },
                        button: "Сгенерировать",
                        title: "Сгенерировать фото",
                        prompt: "Что на фото",
                        negative: "Негативный промпт",
                        negativeHint:
                            "Чего не должно быть на фото: blurry, extra fingers, watermark…",
                        promptHint:
                            "Сцена, одежда, место, свет, ракурс — лучше по-английски.",
                        count: "Сколько фото",
                        custom: "Своё",
                        size: "Размер",
                        sizes: {
                            portrait: "Портрет",
                            square: "Квадрат",
                            landscape: "Пейзаж",
                        },
                        target: "Куда положить",
                        model: "Модель",
                        noModels:
                            "Нет включённой модели для фото по тексту на этом железе",
                        openRegistry: "Базовые модели",
                        submit: "Сгенерировать",
                        started:
                            "Генерация запущена — фото появятся в наборе по мере готовности",
                        busy: "По набору идёт генерация — дождитесь её окончания или отмените на странице «Задачи»",
                        running: "Идёт генерация: {stage}",
                        generated: "Сгенерировано",
                        mySettings: "Мои настройки этой модели",
                        settingsUsed: "Настройки модели",
                        info: {
                            model: "Модель",
                            size: "Размер",
                            seed: "Seed",
                            fullPrompt: "Полный промпт",
                            fullPromptHint: "Как ушёл в модель",
                            loras: "LoRA",
                            noLoras: "Без LoRA",
                            loraModel: "загруженная",
                            loraPersona: "обученная",
                            strength: "сила {value}",
                            settings: "Настройки",
                            copy: "Скопировать",
                            copied: "Скопировано",
                            launchTitle: "Настройки запуска",
                            sizeByReference: "как у первого фото-образца",
                            seedLater:
                                "у каждого фото свой — виден в готовом фото",
                        },
                        promptLabel: "Промпт",
                        details: "{model} · {width}×{height} · seed {seed}",
                    },
                    repeat: {
                        modelMissing:
                            "Модели «{model}» нет или она не подключена — выбрана «{chosen}»",
                        modelMissingNone:
                            "Модели «{model}» нет или она не подключена, а другой подходящей тоже нет",
                        loraGone:
                            "LoRA «{lora}» больше нет или она не подходит к «{model}» — убрана",
                        loraNoFile: "LoRA «{lora}»: файла нет в ComfyUI — убрана",
                        loraNoCheckpoint:
                            "LoRA «{lora}»: нет готовых чекпоинтов — убрана",
                        referencesGone:
                            "Фото-образцов больше нет в этом наборе — будет обычная генерация по тексту",
                        referencesMissing:
                            "Фото-образцов, которых больше нет в наборе: {count} — дополню по остальным",
                        setting: {
                            locked: "«{setting}»: закрыто суперадмином — будет {used} вместо {value}",
                            invalid:
                                "«{setting}»: {value} больше нельзя — будет {used}",
                            missing:
                                "Версии весов «{value}» нет или она не скачана — будет «{used}»",
                        },
                    },
                    move: {
                        to: "Переместить в…",
                        dropHere: "Перенести сюда",
                        moved: "Перенесено фото: {count} → «{name}»",
                        dragging: "Фото: {count}",
                    },
                    sets: "Наборы",
                    newSet: "Новый набор",
                    defaultSetName: "Основной",
                    setName: "Название набора",
                    rename: "Переименовать",
                    edit: "Изменить набор",
                    setNote: "Заметка",
                    save: "Сохранить",
                    deleteSet: "Удалить набор",
                    deleteSetWarning:
                        "Удалятся все фото набора ({count}). Модели персоны останутся, но без набора.",
                    photosCount: "{count} фото",
                    progress: {
                        label: "{count} из 25–40",
                        few: "Мало для обучения",
                        ok: "Можно обучать, но лучше больше",
                        good: "Отличный размер набора",
                        many: "Больше — не значит лучше: оставьте лучшие",
                    },
                    upload: {
                        idle: "Перетащите фото сюда или нажмите",
                        active: "Отпустите — фото загрузятся",
                        sublabel:
                            "JPG, PNG, WebP, AVIF, TIFF, HEIC · от {min} px · до {size}",
                        trigger: "Загрузка фото",
                        queue: "Очередь загрузки",
                        done: "Загружено: {name}",
                    },
                    empty: {
                        title: "В наборе пока нет фото",
                        hint: "Загрузите 25–40 фото одной внешности — из них получится модель персоны.",
                    },
                    noSets: {
                        title: "Наборов пока нет",
                        hint: "Набор — это фото одной внешности. Из него обучается модель персоны.",
                        create: "Создать первый набор",
                    },
                    caption: {
                        label: "Подпись",
                        placeholder:
                            "Что на фото: одежда, место, свет, ракурс. Внешность не описывайте — её запомнит модель.",
                        has: "Есть подпись",
                        none: "Нет подписи",
                        save: "Сохранить подпись",
                        saved: "Подпись сохранена",
                    },
                    viewer: {
                        original: "Оригинал: {width}×{height}",
                        train: "Для обучения: {width}×{height}",
                        position: "{index} из {total}",
                        delete: "Удалить фото",
                        makeCover: "Сделать обложкой персоны",
                        coverSet: "Обложка персоны обновлена",
                        deleteTitle: "Удалить это фото?",
                        prev: "Предыдущее",
                        next: "Следующее",
                        close: "Закрыть",
                        cancelPending: "Отменить это фото",
                    },
                    selection: {
                        selected: "Выбрано: {count}",
                        select: "Выбрать",
                        delete: "Удалить",
                        clear: "Снять выбор",
                        deleteTitle: "Удалить выбранные фото ({count})?",
                    },
                    drag: "Перетащите, чтобы изменить порядок",
                    tips: {
                        title: "Как собрать хороший набор",
                        tip1: "25–40 фото одного человека — без других людей в кадре",
                        tip2: "Разные ракурсы: анфас, три четверти, профиль, крупно и в полный рост",
                        tip3: "Разное освещение, фон и одежда — модель отделит внешность от остального",
                        tip4: "Лицо хорошо видно и в фокусе: без очков, масок, сильных теней",
                        tip5: "Без фильтров, сильной ретуши и надписей",
                    },
                    feedback: {
                        setCreated: "Набор создан",
                        setRenamed: "Набор сохранён",
                        setDeleted: "Набор удалён",
                        deleted: "Фото удалено",
                        deletedMany: "Удалено фото: {count}",
                        conflict:
                            "Набор изменили в другом окне — данные обновлены",
                    },
                },
                appearance: {
                    title: "Паспорт внешности",
                    hint: "Постоянные черты персоны. Подставляются в промпт при генерации фото и подсказывают, что не описывать в подписях.",
                    empty: "—",
                    fields: {
                        gender: "Пол",
                        age: "Возраст на вид",
                        look: "Тип внешности",
                        hairColor: "Цвет волос",
                        hairLength: "Длина волос",
                        hairType: "Тип волос",
                        eyeColor: "Цвет глаз",
                        skinTone: "Тон кожи",
                        freckles: "Веснушки",
                        body: "Телосложение",
                        marks: "Особые приметы",
                        marksHint:
                            "Тату, родинки, пирсинг — по-английски, например: small tattoo on left wrist",
                        style: "Стиль по умолчанию",
                        styleHint:
                            "Одежда, макияж — по-английски, например: minimal makeup, casual style",
                        extra: "Дополнительно",
                        customPrompt: "Своё описание",
                        customPromptHint:
                            "Если заполнено — используется вместо собранного автоматически",
                    },
                    options: {
                        gender: { female: "Женщина", male: "Мужчина" },
                        look: {
                            european: "Европейский",
                            slavic: "Славянский",
                            east_asian: "Восточноазиатский",
                            south_asian: "Южноазиатский",
                            latin: "Латиноамериканский",
                            african: "Африканский",
                            middle_eastern: "Ближневосточный",
                            mixed: "Смешанный",
                        },
                        hairColor: {
                            black: "Чёрные",
                            dark_brown: "Тёмно-каштановые",
                            light_brown: "Русые",
                            blonde: "Блонд",
                            platinum: "Платиновый блонд",
                            red: "Рыжие",
                            auburn: "Медно-каштановые",
                            gray: "Седые",
                            pink: "Розовые",
                            blue: "Синие",
                        },
                        hairLength: {
                            buzz: "Очень короткие",
                            short: "Короткие",
                            shoulder: "До плеч",
                            long: "Длинные",
                            very_long: "Очень длинные",
                        },
                        hairType: {
                            straight: "Прямые",
                            wavy: "Волнистые",
                            curly: "Кудрявые",
                            coily: "Мелкие кудри",
                        },
                        eyeColor: {
                            brown: "Карие",
                            hazel: "Ореховые",
                            green: "Зелёные",
                            blue: "Голубые",
                            gray: "Серые",
                        },
                        skinTone: {
                            fair: "Очень светлая",
                            light: "Светлая",
                            medium: "Средняя",
                            olive: "Оливковая",
                            tan: "Загорелая",
                            brown: "Смуглая",
                            dark: "Тёмная",
                        },
                        body: {
                            slim: "Стройное",
                            athletic: "Спортивное",
                            average: "Среднее",
                            curvy: "Пышные формы",
                            muscular: "Мускулистое",
                            plus_size: "Полное",
                        },
                    },
                    preview: "Так это попадёт в промпт",
                    previewEmpty:
                        "Заполните хотя бы одно поле — здесь появится описание",
                    copied: "Описание скопировано",
                    save: "Сохранить паспорт",
                    saved: "Паспорт сохранён",
                },
                lorasTab: {
                    title: "LoRA",
                    create: "Обучить LoRA",
                    empty: {
                        title: "LoRA пока нет",
                        hint: "LoRA запоминает внешность персоны для генерации. Выберите базовую модель и набор фото — обучение пойдёт само, по ходу появятся чекпоинты и тестовые фото.",
                        create: "Обучить первую",
                    },
                    form: {
                        title: "Обучить LoRA",
                        name: "Название",
                        note: "Заметка",
                        baseModel: "Базовая модель",
                        baseModelHint:
                            "LoRA работает только с моделью, на которой обучена (и с её родственными — например, Raw → Turbo).",
                        dataset: "Набор фото",
                        datasetPhotos: "{name} · {count} фото",
                        triggerWord: "Триггер-слово",
                        triggerWordHint:
                            "Редкое слово, к которому LoRA «привяжет» внешность. Его пишут в промпте, чтобы появилась персона. Пусто — придумаем сами.",
                        regenerate: "Сгенерировать заново",
                        noDatasets:
                            "У персоны пока нет наборов фото. Сначала создайте набор и загрузите фото.",
                        openPhotos: "Открыть «Фото»",
                        noBaseModels:
                            "Нет базовых моделей с обучением LoRA. Попросите SUPERADMIN включить такую модель в «Базовых моделях».",
                        openRegistry: "Открыть «Базовые модели»",
                        blocked: {
                            photos: "В наборе меньше {min} фото — добавьте фото",
                            datasetBusy:
                                "В наборе идёт подписание фото или генерация — дождитесь окончания",
                        },
                        settings: "Настройки обучения",
                        settingsSummary:
                            "{steps} шагов · чекпоинт каждые {every} · тестовые фото с шага {start} · lr {lr} · rank {rank} · {resolution} px",
                        settingsNoSamples:
                            "{steps} шагов · чекпоинт каждые {every} · без тестовых фото · lr {lr} · rank {rank} · {resolution} px",
                        samplesOnlyFinal:
                            "«Проверять с шага» ({start}) не меньше числа шагов ({steps}) — тестовые фото будут только на итоговом шаге",
                        captions: "Подписи",
                        captionsAll: "У всех {count} фото есть подписи",
                        captionsMissing:
                            "{missing} из {count} фото без подписи — у них в обучение пойдёт только триггер-слово",
                        captionsHint:
                            "Для LoRA персоны в подписи описывают всё, кроме внешности: одежду, позу, фон, свет. Внешность запомнится за триггер-словом.",
                        captionsOpen: "Подписать",
                        prompts: "Проверочные промпты",
                        promptsHint:
                            "По ним в ходе обучения делаются тестовые фото — по сетке «шаг × промпт» выберете лучший чекпоинт. Пишите с триггер-словом.",
                        addPrompt: "Добавить промпт",
                        removePrompt: "Убрать",
                        reset: "Вернуть по умолчанию",
                        time: "Обучение идёт часами. Если оборвётся связь или выключится компьютер — оно подождёт и продолжит с последнего чекпоинта. Можно закрыть страницу — прогресс виден в шапке.",
                        start: "Начать обучение",
                    },
                    status: {
                        TRAINING: "Учится",
                        READY: "Готова",
                        FAILED: "Ошибка",
                        CANCELLED: "Остановлена",
                    },
                    card: {
                        facts: "{base} · {count} фото · {steps} шагов · набор «{dataset}»",
                        started: "начата {time}",
                        finished: "закончена {time}",
                        unavailable: "базовая модель недоступна",
                        trigger: "Триггер-слово",
                        copyTrigger: "Скопировать",
                        copied: "Скопировано",
                        settings: "Настройки обучения",
                        prompts: "Проверочные промпты",
                        checkpoint: "Чекпоинт — это и есть LoRA",
                        last: "последний",
                        step: "шаг {step}",
                        noCheckpoints: "Чекпоинтов пока нет",
                        selected: "Чекпоинт выбран",
                        samples: "Тестовые фото",
                        samplesHint:
                            "Строки — проверочные промпты, столбцы — шаги. Ищите шаг, где уже похоже, но ещё нет «пластика» и одинаковых поз. Нажмите на шаг — он станет вашей LoRA.",
                        noSamples: "Тестовых фото пока нет",
                        stepColumn: "Шаг {step}",
                        pickStep: "Использовать шаг {step}",
                        noFileForStep: "На этом шаге нет чекпоинта",
                        stop: "Остановить",
                        stopConfirm: "Остановить обучение?",
                        stopWarning:
                            "AI-Toolkit сохранит последний чекпоинт; готовые чекпоинты и тестовые фото останутся. Потом можно «Продолжить».",
                        resume: "Продолжить",
                        resumeHint:
                            "AI-Toolkit продолжит с последнего сохранённого чекпоинта, готовые чекпоинты останутся",
                        rename: "Переименовать",
                        renameTitle: "Название и заметка",
                        delete: "Удалить",
                        deleteConfirm: "Удалить «{name}»?",
                        deleteWarning:
                            "Удалятся файлы LoRA, все чекпоинты и тестовые фото. Отменить нельзя.",
                    },
                    reason: {
                        cancelled: "Остановлено вручную",
                        stoppedInTrainer: "Остановлено в интерфейсе AI-Toolkit",
                        notStarted:
                            "Задача обучения закончилась раньше, чем AI-Toolkit начал учить",
                    },
                    live: {
                        queued: "Ждёт очереди в AI-Toolkit",
                        starting: "AI-Toolkit готовит обучение: {info}",
                        running: "Идёт в AI-Toolkit: шаг {step} из {total}",
                        runningSpeed:
                            "Идёт в AI-Toolkit: шаг {step} из {total} · {speed}",
                        stopping:
                            "Останавливается — AI-Toolkit сохраняет последний чекпоинт",
                        offline:
                            "AI-Toolkit не отвечает — что с обучением, неизвестно. Запустите AI-Toolkit, статус обновится сам",
                        detached:
                            "Задача сайта за обучением сейчас не следит — статус берётся прямо из AI-Toolkit, страница обновляет его сама",
                        detachedRunning:
                            "Но в AI-Toolkit эта задача всё ещё идёт: шаг {step} из {total}",
                        detachedQueued:
                            "Но в AI-Toolkit эта задача стоит в очереди — запустится сама, когда очередь освободится",
                        detachedStopping:
                            "AI-Toolkit ещё останавливает эту задачу — сохраняет последний чекпоинт",
                    },
                    outcome: {
                        failed: "Обучение не удалось",
                        cancelled: "Обучение остановлено",
                        ready: "Обучение завершено",
                        atStep: "дошло до шага {step} из {total}",
                        kept: "Готовые чекпоинты и тестовые фото сохранены — их можно использовать",
                        nothing: "Чекпоинтов не успело появиться",
                        checkpoints: "чекпоинтов: {count}",
                        trainerMessage: "Сообщение AI-Toolkit: {info}",
                    },
                    errors: {
                        training:
                            "LoRA ещё учится — сначала остановите обучение",
                        trainerOffline:
                            "AI-Toolkit не отвечает (компьютер выключился или его закрыли) — запустите его и повторите",
                        datasetBusy:
                            "В наборе идёт подписание фото или генерация — дождитесь окончания, иначе LoRA выучится на неполных подписях",
                    },
                    feedback: {
                        started: "Обучение запущено",
                        updated: "Сохранено",
                        deleted: "LoRA удалена",
                        stopped: "Обучение остановлено",
                        stopping:
                            "Останавливается — AI-Toolkit сохраняет последний чекпоинт, статус обновится сам",
                    },
                },
                page: {
                    tabs: {
                        overview: "Обзор",
                        photos: "Фото",
                        loras: "LoRA",
                    },
                    notFound: "Персона не найдена или у вас нет к ней доступа",
                    backToList: "К списку персон",
                    avatar: "Аватар",
                    avatarHint:
                        "Обложка персоны в списке. Квадрат, обрежется по центру.",
                    details: "Основное",
                    summary: "Сводка",
                    createdAt: "Создана",
                    updatedAt: "Изменена",
                    save: "Сохранить",
                    saved: "Изменения сохранены",
                    conflict:
                        "Персону изменили в другом окне или это сделал другой администратор. Загрузите свежие данные и повторите.",
                    reload: "Загрузить свежие данные",
                },
                filter: {
                    sortBy: "Сортировка",
                    createdAt: "По дате создания",
                    updatedAt: "По дате изменения",
                    name: "По имени",
                },
                form: {
                    title: "Новая персона",
                    name: "Имя",
                    note: "Заметка",
                },
                actions: {
                    create: "Создать",
                    delete: "Удалить",
                    more: "Ещё",
                    open: "Открыть",
                },
                deleteWarning:
                    "Удалятся все фото, наборы и LoRA этой персоны. Отменить нельзя.",
                activeTasks:
                    "По персоне идут задачи. Дождитесь их окончания или отмените их во вкладке «Задачи».",
                feedback: {
                    created: "Персона «{name}» создана",
                    deleted: "Персона удалена",
                },
            },
            modelSettings: {
                name: "Мои настройки моделей",
                subtitle:
                    "Ваши значения для каждой включённой модели: с ними идут ваши генерации и подписи. Закрытое администратором поменять нельзя.",
                empty: "Включённых моделей нет — их включает SUPERADMIN на странице «Базовые модели»",
                model: "Модель",
            },
            aiModels: {
                aboutModel: "О модели",
                name: "Базовые модели",
                subtitle:
                    "Какие нейросети доступны на платформе. Выключенные модели не видны админам и не тратят ресурсы.",
                primary: "Основные",
                auxiliary: "Вспомогательные",
                tabs: {
                    all: "Все",
                },
                engine: {
                    title: "Движок генерации",
                    online: "ComfyUI подключён",
                    offline: "ComfyUI не отвечает",
                    version: "версия {version}",
                    device: "устройство {device}",
                    memory: "память {free} из {total} ГБ свободно",
                    queue: "в очереди: {running} выполняется, {pending} ждёт",
                    offlineHint:
                        "Запустите ComfyUI Desktop (экземпляр «ai») и проверьте адрес {url}. Генерация недоступна, пока он не отвечает.",
                    checked: "проверено {time}",
                },
                trainer: {
                    title: "Обучение LoRA",
                    online: "AI-Toolkit подключён",
                    offline: "AI-Toolkit не отвечает",
                    jobs: "обучений: {running} идёт, {queued} ждёт",
                    folder: "результаты: {folder}",
                    offlineHint:
                        "Запустите AI-Toolkit (./run_mac.zsh в папке ai-toolkit) и проверьте адрес {url}. Обучение LoRA недоступно, пока он не отвечает.",
                },
                params: {
                    title: "Настройки",
                    defaultsHint:
                        "Значения по умолчанию для всех админов. Замок — админам менять нельзя (у них будет это значение). Сбросить — вернуть исходное значение из кода.",
                    mineHint:
                        "Ваши значения для этой модели — с ними идут ваши генерации. Закрытые администратором изменить нельзя.",
                    empty: "Настроек нет — модель пока не подключена к ComfyUI",
                    onlyFor: "Только для: {actions}",
                    lorasTitle: "LoRA стиля",
                    lorasHint:
                        "Готовые LoRA к этой модели: стиль, реализм. Сила 0 — выключена; можно включить несколько сразу. Действуют только в генерации по тексту.",
                    trainingTitle: "Обучение LoRA",
                    trainingHint:
                        "Как учится LoRA персоны в AI-Toolkit. Общие для всех версий весов; действуют только в обучении — на генерацию не влияют.",
                    range: "от {min} до {max}",
                    on: "Вкл",
                    off: "Выкл",
                    lock: "Закрыть для админов",
                    unlock: "Открыть для админов",
                    lockedBadge: "Закрыто",
                    changed: "Изменено",
                    registryValue: "Исходное: {value}",
                    resetRegistry: "Сбросить к исходному",
                    resetDefault: "Сбросить к значению по умолчанию",
                    defaultInvalid:
                        "Сохранённое значение {value} вне допустимых границ — используется исходное",
                    lockedMine:
                        "Закрыто администратором — используется {value}",
                    mineKept:
                        "Ваше значение {value} вернётся, если настройку откроют",
                    mineInvalid:
                        "Ваше значение {value} вне допустимых границ — используется {fallback}",
                    differs: "Отличается от значения по умолчанию ({value})",
                    notDownloaded: "не скачана",
                    weightsNotDownloaded:
                        "Эта версия весов не скачана в ComfyUI — генерация с ней откажет, пока не скачаете файлы",
                    notConnectedNote:
                        "Модель пока не подключена к ComfyUI — значения можно выставить заранее, они начнут работать после подключения",
                    openSettings: "Открыть настройки модели",
                    filesMissing:
                        "Нужные файлы не скачаны в ComfyUI — включить нельзя",
                    save: "Сохранить",
                    discard: "Отменить изменения",
                    saved: "Настройки сохранены",
                    conflict:
                        "Настройки изменили в другом окне — загружены свежие, проверьте и сохраните снова",
                    unsaved: "Есть несохранённые изменения",
                    configure: "Настроить",
                    runChanged:
                        "Изменения действуют только на этот запуск. Сохраните — станут вашими настройками и в следующий раз.",
                    runChangedCount: "изменено: {count}",
                    runMine:
                        "Здесь ваши сохранённые настройки. Сбросить — вернуть стандартные.",
                    resetAll: "Сбросить к стандартным",
                    saveMine: "Сохранить как мои",
                },
                loras: {
                    title: "LoRA",
                    hint: "LoRA для генерации на этой модели — общие для всех админов. Подходят всем моделям семейства ({family}). Файл кладётся в папку LoRA ComfyUI на GPU-машине, здесь — описание.",
                    add: "Добавить LoRA",
                    edit: "Изменить LoRA",
                    empty: "LoRA пока нет",
                    strength: "сила {value}",
                    noFile: "Файла нет в ComfyUI",
                    noFileHint:
                        "Положите файл в папку LoRA ComfyUI на GPU-машине — пометка исчезнет сама. Пока файла нет, выбрать эту LoRA в генерации нельзя.",
                    unchecked:
                        "ComfyUI не отвечает — наличие файла не проверено",
                    source: "Источник",
                    copied: "Скопировано: {word}",
                    delete: "Удалить",
                    deleteConfirm: "Удалить LoRA «{name}»?",
                    deleteWarning:
                        "Удалится только описание на сайте — файл в ComfyUI останется.",
                    form: {
                        file: "Файл",
                        fileHint:
                            "Выберите из файлов ComfyUI или впишите имя сами (например, «krea2/style.safetensors») — файл можно положить и позже",
                        filesOffline:
                            "ComfyUI не отвечает — список файлов недоступен, впишите имя сами",
                        fileMissing:
                            "Такого файла пока нет в ComfyUI — LoRA сохранится, но выбрать её в генерации можно будет, когда файл появится",
                        added: "уже добавлена",
                        name: "Название",
                        note: "Заметка",
                        strength: "Сила по умолчанию",
                        strengthHint:
                            "С ней LoRA добавляется в генерацию; дальше — ползунком",
                        triggers: "Триггер-слова",
                        triggersHint:
                            "Слова, которые включают LoRA в промпте. Может не быть ни одного",
                        trigger: "Слово",
                        triggerNote: "Что значит (по желанию)",
                        addTrigger: "Добавить слово",
                        removeTrigger: "Убрать",
                        sourceUrl: "Ссылка, откуда взята (по желанию)",
                        save: "Сохранить",
                    },
                    feedback: {
                        created: "LoRA «{name}» добавлена",
                        updated: "LoRA сохранена",
                        deleted: "LoRA удалена",
                    },
                },
                files: {
                    path: "На диске: {path}",
                },
                versions: {
                    title: "Версии весов",
                    hint: "Версия — свои файлы модели и свои стандартные настройки (шаги, CFG…). Все версии хранятся на сайте и правятся здесь. В «Настроить» версия выбирается отдельным блоком, её настройки — ниже. Новую удобно добавить «на основе» существующей. Файлы кладутся в папки ComfyUI на GPU-машине руками.",
                    add: "Добавить версию",
                    edit: "Изменить",
                    copy: "Создать на её основе",
                    delete: "Удалить",
                    deleteConfirm: "Удалить версию «{name}»?",
                    deleteWarning:
                        "Файлы в ComfyUI останутся. Где версия выбрана, дальше возьмётся основная; её свои значения настроек тоже удалятся.",
                    main: "Основная",
                    mainHint:
                        "Выбрана по умолчанию; пустые файлы (энкодер, VAE) других версий берутся у неё",
                    makeMain: "Сделать основной",
                    errors: {
                        mainFiles:
                            "У основной версии должны быть все файлы — заполните энкодер и VAE",
                        mainDelete:
                            "Основную версию удалить нельзя — сначала сделайте основной другую",
                    },
                    off: "нет у версии",
                    ownSettings: "Свои настройки: {list}",
                    noOwnSettings: "Настройки — общие для модели",
                    source: "Источник",
                    about: "О версии",
                    viewing: "Настройки версии:",
                    saveFirst:
                        "Сначала сохраните или отмените изменения этой версии",
                    settingsOf: "Настройки версии «{label}»",
                    form: {
                        from: "Взять настройки из…",
                        fromHint:
                            "Подставятся файлы, описание и настройки выбранной версии — дальше можно поменять",
                        none: "Не брать",
                        label: "Название",
                        description: "Описание (по желанию)",
                        descriptionHint:
                            "Коротко: что за версия, чем отличается — видно по ⓘ рядом с выбором версии",
                        files: "Файлы",
                        filesHint:
                            "Из папок ComfyUI или впишите имя сами. Пустой энкодер или VAE — как у основной «{label}»",
                        filesMain:
                            "Из папок ComfyUI или впишите имя сами. Основная версия — нужны все файлы",
                        more: "Энкодер и VAE",
                        slot: {
                            model: "Модель",
                            clip: "Текстовый энкодер",
                            vae: "VAE",
                        },
                        required: "обязательно",
                        slotFallback: "Пусто — {file}",
                        filesOffline:
                            "ComfyUI не отвечает — список файлов недоступен, впишите имя сами",
                        fileMissing:
                            "Такого файла пока нет в ComfyUI — версия сохранится, но выбрать её можно будет, когда файл появится",
                        settings: "Настройки версии",
                        settingsHint:
                            "Стандартное значение и границы у этой версии; выключенная настройка у версии не показывается и не работает. Обучение LoRA — общее для модели, его здесь нет.",
                        enabled: "Есть у версии",
                        default: "Стандартное",
                        min: "От",
                        max: "До",
                        reset: "Как у модели",
                        notNumber: "Нужно число",
                        badRange: "«От» больше «До»",
                        outOfRange: "Стандартное значение вне границ",
                        sourceUrl: "Ссылка, откуда взята (по желанию)",
                        save: "Сохранить",
                    },
                    feedback: {
                        created: "Версия «{name}» добавлена",
                        updated: "Версия сохранена",
                        deleted: "Версия удалена",
                        mainSet: "Версия стала основной",
                    },
                },
                page: {
                    tabs: {
                        general: "Основные",
                        versions: "Версии весов",
                        loras: "LoRA",
                    },
                    configure: "Настроить",
                    enabled: "Модель включена",
                    disabled: "Модель выключена",
                    notFound: "Модель не найдена",
                    back: "К базовым моделям",
                },
                settings: {
                    weights: {
                        label: "Версия весов",
                        hint: "Какие файлы модели грузит ComfyUI: сжатые (GGUF, INT8) — меньше памяти, подходят для Mac; полные (BF16) или FP8 — точнее, для видеокарт NVIDIA. Выбрать можно только скачанную версию — сайт проверяет файлы в ComfyUI. Если ComfyUI не отвечает, проверить нельзя: тогда выбор открыт, а генерация откажет, если файлов нет. По умолчанию админам менять нельзя: если у админов разные версии, ComfyUI будет перегружать модель между их задачами (это десятки секунд или минуты каждый раз).",
                    },
                    steps: {
                        label: "Шаги",
                        hint: "Сколько раз модель уточняет картинку. Больше — детальнее, но дольше (время растёт почти пропорционально). У быстрых моделей (Turbo, Klein, Fibo Turbo) обычно 4–16 — больше не улучшает и может пережечь картинку; у полных (Z-Image base) — 25–50.",
                    },
                    cfg: {
                        label: "CFG",
                        hint: "Насколько строго модель следует промпту. 1 — промпт как подсказка, негатив («Чего не надо») не считается вовсе. Выше 1 — строже к промпту и работает негатив, но генерация вдвое дольше. Быстрые (дистиллированные) модели обучены на 1: выше обычно портит картинку (пересвет, «пластик»). Полные модели — обычно 3–5.",
                    },
                    guidance: {
                        label: "Guidance",
                        hint: "У моделей FLUX вместо CFG: насколько сильно картинка подчиняется промпту, без замедления (в отличие от CFG). Больше — точнее к промпту, но контрастнее и «пластиковее»; меньше — естественнее, но может отходить от описания. Авторы FLUX.2 советуют 4.",
                    },
                    sampler: {
                        label: "Сэмплер",
                        hint: "Способ, которым модель убирает шум шаг за шагом. Лучше всего — тот, что советуют авторы модели (стоит по умолчанию). euler — простой и предсказуемый; res_multistep — для Z-Image; dpmpp_2m — частый выбор для полных моделей; варианты с «ancestral» и «sde» добавляют случайность — каждый запуск разнее.",
                    },
                    scheduler: {
                        label: "Расписание шума",
                        hint: "Как распределены шаги: где модель тратит больше усилий — на общую композицию или на мелкие детали. simple подходит большинству новых моделей; karras и beta — смещают усилия к деталям. Меняйте вместе с сэмплером, если знаете зачем.",
                    },
                    shift: {
                        label: "Shift",
                        hint: "Баланс между композицией и деталями у моделей на «flow»-основе (Z-Image). Больше — модель дольше «думает» над общей формой (лучше композиция и большие размеры, но может мылить детали); меньше — больше внимания мелочам. По умолчанию 3.",
                    },
                    referenceMegapixels: {
                        label: "Размер фото-образца",
                        hint: "До скольких мегапикселей ужимать фото персоны перед правкой («Дополнить»). От этого зависит и размер результата. 1 Мп — как учили модель и как нужно для набора LoRA; больше — детальнее, но дольше и больше памяти; меньше — быстрее, но теряются черты лица.",
                    },
                    upsampler: {
                        label: "Расширитель промпта",
                        hint: "Перед генерацией языковая модель разворачивает ваш короткий промпт в подробное описание сцены (у Klein в «Дополнить» — ещё и смотрит на фото-образцы). Модель точнее понимает идею, но генерация дольше: сначала пишется текст. У FLUX 3 Klein это отдельная модель Qwen3.5-9B — нужна ещё ≈10 ГБ памяти (на Mac 24 ГБ уходит в подкачку) и файл qwen3.5_9b_flux3_prompt_upsampler_int8_convrot.safetensors в ComfyUI (models/text_encoders), без него включить нельзя. У MOSS Image расширитель — её же энкодер: лишней памяти и файлов не нужно, авторы шаблона ComfyUI держат его включённым.",
                    },
                    fastLora: {
                        label: "Быстрый режим",
                        hint: "Встроенная LoRA-ускоритель: картинка за меньшее число шагов (у MOSS Image — 8 вместо 25–50, в разы быстрее). Пока включён, «Шаги» и «CFG» из настроек не действуют — стоят значения, под которые обучена LoRA (у MOSS — 8 шагов и CFG 1), поэтому негатив («Чего не надо») не работает. Качество чуть ниже полного режима, LoRA от сообщества и ещё дорабатывается. Работает только в генерации по тексту. Нужен файл LoRA в ComfyUI (models/loras) — без него включить нельзя.",
                    },
                    loraAmateurSnapshot: {
                        label: "LoRA «Любительское фото»",
                        hint: "Стиль живого снимка на телефон: естественный свет, простая композиция, без глянца и «студийности» (amateursnapshot, AI-Toolkit, rank 32). Сила: 0 — выключена, 0,5–0,8 — заметно, 1 — во всю силу (может спорить с промптом). Только в генерации по тексту. Нужен файл amateursnapshot_moss.safetensors в ComfyUI (models/loras).",
                    },
                    loraRealisticCandid: {
                        label: "LoRA «Реализм, случайный кадр»",
                        hint: "Фотореализм и «случайные» кадры, как без постановки: кожа, свет, мелкие несовершенства (слияние moss_style_v1 и nicegirls_v2_moss, rank 64). Сила: 0 — выключена, 0,4–0,7 — обычно хватает; вместе с «Любительским фото» снижайте обе. Только в генерации по тексту. Нужен файл moss_realistic_candid_lora.safetensors в ComfyUI (models/loras).",
                    },
                    loraIvdaria: {
                        label: "LoRA персонажа «ivdaria»",
                        hint: "Внешность выдуманного персонажа ivdaria (своя LoRA, обучена в AI-Toolkit на Krea 2). Сила: 0 — выключена, 1–1,5 — лицо персонажа (в исходном workflow — 1,5); выше — может портить картинку. Только в генерации по тексту. Нужен файл ivdaria_krea2_final.safetensors в ComfyUI (models/loras).",
                    },
                    loraRealisticSnapshotKrea: {
                        label: "LoRA «Реалистичный снимок»",
                        hint: "Стиль живого реалистичного снимка под Krea 2 (RealisticSnapshotKrea2 V2): естественный свет, кожа, без глянца. Сила: 0 — выключена, 0,5–0,7 — обычно хватает (в исходном workflow — 0,6); вместе с LoRA персонажа снижайте, если лицо «уплывает». Только в генерации по тексту. Нужен файл RealisticSnapshotKrea2V2.safetensors в ComfyUI (models/loras).",
                    },
                    maxTokens: {
                        label: "Длина текста",
                        hint: "Максимальная длина подписи или промпта, который пишет модель (в токенах, ≈ ¾ слова). 256 хватает на подробную подпись; больше — длиннее и дольше, текст может начать повторяться.",
                    },
                    numBeams: {
                        label: "Лучи поиска",
                        hint: "Сколько вариантов текста модель держит одновременно, выбирая лучший. Больше — аккуратнее формулировки, но медленнее и больше памяти. 3 — хороший баланс; 1 — быстрее всего.",
                    },
                    doSample: {
                        label: "Случайность",
                        hint: "Выключено — одно и то же фото всегда даёт один и тот же текст (удобно для подписей к обучению). Включено — текст каждый раз немного другой, живее, но может ошибаться чаще.",
                    },
                    trainSteps: {
                        label: "Шаги обучения",
                        hint: "Сколько раз модель смотрит на фото и подправляет LoRA. Мало — персона не похожа; много — переобучение: везде одна поза, фон и «пластик». Ориентир — около 100 шагов на фото (20 фото → 2000). Лучший шаг всё равно выбирается по сетке тестовых фото.",
                    },
                    trainLearningRate: {
                        label: "Скорость обучения (lr)",
                        hint: "Насколько сильно LoRA меняется за один шаг. Выше — учится быстрее, но легче «сломать» (артефакты, пережжённые цвета); ниже — аккуратнее, но нужно больше шагов. Для персоны обычно 0.0001. У оптимизатора prodigy ставьте 1 — он подбирает шаг сам.",
                    },
                    trainRank: {
                        label: "Rank (ёмкость LoRA)",
                        hint: "Сколько деталей LoRA может запомнить. Больше — точнее черты, но файл больше и легче переобучить; меньше — легче и обобщает лучше. Для лица персоны — 16–32.",
                    },
                    trainAlpha: {
                        label: "Alpha",
                        hint: "Сила обучения относительно Rank. Обычно равна Rank; меньше Rank — обучение мягче (как будто ниже скорость).",
                    },
                    trainResolution: {
                        label: "Размер фото при обучении",
                        hint: "До какого размера ужимать фото набора (без обрезки — по группам пропорций). 1024 — детальнее, но в разы дольше и больше памяти; 768 — хороший баланс для Mac; несколько размеров сразу — LoRA устойчивее к разным размерам генерации, но дольше.",
                    },
                    trainBatch: {
                        label: "Фото за шаг",
                        hint: "Сколько фото модель видит за один шаг. Больше — обучение ровнее, но нужно больше памяти. На Mac — 1.",
                    },
                    trainOptimizer: {
                        label: "Оптимизатор",
                        hint: "Способ подправлять LoRA. adamw8bit — экономит память, через bitsandbytes, только NVIDIA (по умолчанию); adamw — обычный, точнее, но больше памяти; adamw8 — свой 8-битный AI-Toolkit, работает и на Mac, но в нынешней версии падает на первом сохранении чекпоинта — не выбирайте; prodigy — сам подбирает скорость (lr ставьте 1).",
                    },
                    trainFocus: {
                        label: "Упор обучения",
                        hint: "На что сильнее учить: «content» — содержание (кто на фото, форма лица); «style» — стиль и мелкие детали (цвет, фактура); «balanced» — поровну. Для персоны обычно balanced или content.",
                    },
                    trainCaptionDropout: {
                        label: "Пропуск подписи",
                        hint: "Доля шагов, на которых подпись к фото не показывается (0.05 = 5%). Так LoRA узнаёт персону и без точных слов промпта. 0 — всегда с подписью.",
                    },
                    trainSaveEvery: {
                        label: "Чекпоинт каждые … шагов",
                        hint: "Как часто сохранять промежуточную LoRA. По ним выбирается лучший шаг — где уже похоже, но ещё не переобучено. Чаще — больше выбор, но больше файлов.",
                    },
                    trainSamples: {
                        label: "Тестовые фото",
                        hint: "Делать ли тестовые фото по проверочным промптам. Они делаются на каждом чекпоинте (начиная с шага из «Проверять с шага») и на итоговом шаге — по ним в сетке выбирается лучший чекпоинт. Каждое фото на Mac — минуты. Выключено — только чекпоинты, выбирать придётся вслепую.",
                    },
                    trainSampleStart: {
                        label: "Проверять с шага",
                        hint: "С какого шага делать тестовые фото на чекпоинтах. В начале обучения персона ещё не похожа — фото там только тратят время. Чекпоинты до этого шага всё равно сохраняются (это быстро), просто без фото. Больше числа шагов — фото будут только на итоговом шаге.",
                    },
                    trainQuantize: {
                        label: "Сжимать модель (8 бит)",
                        hint: "Базовая модель при обучении хранится в 8 битах — памяти нужно примерно вдвое меньше, качество почти не страдает. На Mac и картах до 24 ГБ — обязательно. По умолчанию админам менять нельзя.",
                    },
                    trainLowVram: {
                        label: "Экономия памяти",
                        hint: "Части модели держатся в обычной памяти и подгружаются по мере нужды — влезает в меньшую память, но обучение медленнее. На Mac 24 ГБ — включить; на картах от 48 ГБ можно выключить. По умолчанию админам менять нельзя.",
                    },
                    trainCacheText: {
                        label: "Кешировать подписи",
                        hint: "Подписи заранее, один раз прогоняются через текстовый кодировщик, и он выгружается из видеопамяти — освобождается несколько ГБ, обучение быстрее. Выключать незачем; без этого Krea 2 на картах до 24 ГБ не влезает и обучение почти стоит.",
                    },
                },
                weights: {
                    title: "Версии весов",
                    current: "Сейчас используется",
                    downloaded: "Скачана",
                    notDownloaded: "Не скачана",
                    unknown: "Не проверено — ComfyUI не отвечает",
                    noFiles: "Файлы ещё не описаны — модель пока не подключена",
                    autoDownload: "Скачается сама при первом запуске",
                },
                status: {
                    connected: "Подключена",
                    connectedHint: "Есть воркфлоу ComfyUI — можно запускать",
                    notConnected: "Не подключена",
                    notConnectedHint:
                        "Есть только описание — запускать пока нельзя. Включить можно заранее: модель появится в окнах, как только её подключат (docs/connect-model.md).",
                    capabilityNotConnected:
                        "Для этого действия модель пока не подключена",
                },
                capability: {
                    TEXT_TO_IMAGE: "Фото по тексту",
                    IMAGE_EDIT: "Редактирование фото",
                    LORA_TRAINING: "Обучение LoRA",
                    IMAGE_TO_VIDEO: "Видео из фото",
                    CAPTION: "Подписи к фото",
                    UPSCALE: "Увеличение",
                    DETAIL: "Доработка лица и рук",
                    SEGMENT: "Маски",
                    POSE: "Поза",
                    BG_REMOVE: "Удаление фона",
                    FACE: "Лица",
                    TTS: "Озвучка",
                    LIPSYNC: "Синхронизация губ",
                    PROMPT_HELPER: "Помощник промптов",
                },
                enabled: "Включена",
                disabled: "Выключена",
                defaultFor: "По умолчанию: {capabilities}",
                defaults: {
                    title: "По умолчанию",
                    hint: "Какая модель выбрана заранее для каждого действия. Список — только из включённых.",
                    none: "Не выбрано",
                    noModels: "Нет включённых моделей",
                },
                feedback: {
                    enabled: "Модель включена",
                    disabled: "Модель выключена",
                    defaultSet: "Модель по умолчанию сохранена",
                    defaultCleared: "Модель по умолчанию снята",
                },
            },
            admins: {
                name: "Администраторы",
                status: {
                    all: "Все",
                    active: "Активирован",
                    blocked: "Заблокирован",
                },
                filter: {
                    status: "Статус",
                    sortBy: "Сортировка по",
                    createdAt: "Дата регистрации",
                    lastLoginAt: "Дата входа",
                    lastSeenAt: "Последняя активность",
                },
                empty: "Администраторов пока нет",
                noteLabel: "Заметка",
                notePlaceholder: "Информация о роли, задачах...",
                lastSeen: "Онлайн {time}",
                lastLogin: "Вход {time}",
                joined: "Зарегистрирован {time}",
                noSessions: "Нет активных сессий",
                deleteWarning:
                    "Вместе с администратором будут удалены все его персоны ({count}) — фото, наборы и LoRA, а его задачи остановлены. Отменить нельзя.",
                deleteWarningEmpty: "Отменить нельзя.",
                personas: "Персоны ({count})",
                actions: {
                    block: "Заблокировать",
                    unblock: "Разблокировать",
                    delete: "Удалить",
                    sessions: "Сессии",
                    updateNote: "Сохранить заметку",
                    addNote: "Добавить заметку",
                    deleteSession: "Завершить сессию",
                    deleteAllSessions: "Завершить все сессии",
                },
                feedback: {
                    blocked: "Администратор заблокирован",
                    unblocked: "Блокировка снята",
                    deleted: "Администратор удалён",
                    noteUpdated: "Заметка обновлена",
                    sessionDeleted: "Сессия завершена",
                    allSessionsDeleted: "Все сессии завершены",
                },
                sessions: {
                    title: "Сессии",
                    empty: "Активных сессий нет",
                    deleteAll: "Завершить все",
                },
            },
            users: {
                name: "Пользователи",
                status: {
                    all: "Все",
                    active: "Активирован",
                    noactive: "Не активирован",
                    blocked: "Заблокирован",
                },
                filter: {
                    status: "Статус",
                    sortBy: "Сортировка по",
                    createdAt: "Дата регистрации",
                    lastLoginAt: "Дата входа",
                    lastSeenAt: "Последняя активность",
                },
                empty: "Пользователей пока нет",
                noteLabel: "Заметка",
                notePlaceholder: "Заметки о пользователе...",
                lastSeen: "Онлайн {time}",
                lastLogin: "Вход {time}",
                joined: "Зарегистрирован {time}",
                noSessions: "Нет активных сессий",
                actions: {
                    block: "Заблокировать",
                    activate: "Активировать",
                    delete: "Удалить",
                    updateNote: "Сохранить заметку",
                    addNote: "Добавить заметку",
                    deleteSession: "Завершить сессию",
                    deleteAllSessions: "Завершить все сессии",
                },
                feedback: {
                    blocked: "Пользователь заблокирован",
                    activated: "Пользователь активирован",
                    deleted: "Пользователь удалён",
                    noteUpdated: "Заметка обновлена",
                    sessionDeleted: "Сессия завершена",
                    allSessionsDeleted: "Все сессии завершены",
                },
                sessions: {
                    title: "Сессии",
                    empty: "Активных сессий нет",
                    deleteAll: "Завершить все",
                },
            },
            invitation: {
                name: "Приглашения",
                register: {
                    title: "Создание аккаунта",
                    feedback: {
                        success: "Аккаунт создан. Можете войти.",
                        expired: "Ссылка приглашения истекла.",
                        revoked: "Ссылка приглашения была отозвана.",
                    },
                },
                actions: {
                    create: "Создать приглашение",
                    delete: "Удалить",
                    revoke: "Отозвать",
                    unrevoke: "Восстановить",
                    resend: "Отправить повторно",
                    updateNote: "Сохранить заметку",
                    addNote: "Добавить заметку",
                },
                status: {
                    all: "Все",
                    active: "Активно",
                    expired: "Истекло",
                    revoked: "Отозвано",
                },
                linkCopied: "Ссылка скопирована",
                linkLabel: "Ссылка приглашения",
                noteLabel: "Заметка",
                notePlaceholder: "Например, кому и зачем выдано",
                expiresAt: "Истекает через {time}",
                expiredAt: "Истекло {time}",
                revokedAt: "Отозвано {time}",
                empty: "Приглашений пока нет",
                form: {
                    title: "Новое приглашение",
                    email: "Email администратора",
                    note: "Заметка",
                },
                feedback: {
                    created: "Приглашение отправлено на {email}",
                    deleted: "Приглашение удалено",
                    revoked: "Приглашение отозвано",
                    resent: "Приглашение повторно отправлено на {email}",
                    noteUpdated: "Заметка обновлена",
                    alreadyExists: "Приглашение для этого email уже существует",
                    adminAlreadyExists:
                        "Администратор с таким email уже существует",
                    alreadyRevoked: "Приглашение уже отозвано",
                    notRevoked: "Приглашение не отозвано",
                    isRevoked:
                        "Приглашение отозвано и не может быть отправлено повторно",
                    unrevoked: "Приглашение восстановлено",
                },
            },
            login: {
                name: "Вход",
                feedback: {
                    success: {
                        loginSuccess: "Авторизация успешна!",
                    },
                },
            },
            forgotPassword: {
                changePassword: {
                    name: "Смена пароля",
                    feedback: {
                        success: {
                            changeSuccess: "Смена пароля успешна!",
                        },
                        errors: {
                            timeout:
                                "Закончился срок действия ссылки восстановления! пройдите еще раз процедуру отправки",
                            notFound:
                                "Ссылка недействительна! пройдите еще раз процедуру отправки",
                        },
                    },
                },
                name: "Забыли пароль?",
                login: "Вернуться ко входу",
                feedback: {
                    errors: {
                        alreadySent:
                            "Письмо с ссылкой на восстановление уже было отправлено. Время действия ссылки: {time}",
                    },
                    success:
                        "Письмо с ссылкой на восстановление отправлено. Время действия ссылки: {time}",
                },
            },
        },

        activate: {
            feedback: {
                success: {
                    accountActivate: "Аккаунт успешно активирован.",
                },
                errors: {
                    notValid: "Ссылка недействительна!",
                    expired: "Вышло время действия ссылки",
                },
            },
        },
        forgotPassword: {
            changePassword: {
                name: "Смена пароля",
                feedback: {
                    success: {
                        changeSuccess: "Смена пароля успешна!",
                    },
                    errors: {
                        timeout:
                            "Закончился срок действия ссылки восстановления! пройдите еще раз процедуру отправки",
                        notFound:
                            "Ссылка недействительна! пройдите еще раз процедуру отправки",
                    },
                },
            },
            name: "Забыли пароль?",
            login: "Вернуться ко входу",
            feedback: {
                errors: {
                    alreadySent:
                        "Письмо с ссылкой на восстановление уже было отправлено. Время действия ссылки: {time}",
                },
                success:
                    "Письмо с ссылкой на восстановление отправлено. Время действия ссылки: {time}",
            },
        },
        profile: {
            name: "Мой аккаунт",
            settings: {
                name: "Настройки",
                groups: {
                    account: "Аккаунт",
                    other: "Прочее",
                },
                profile: {
                    name: "Профиль",
                },
                password: {
                    name: "Пароль",
                    subtitle: "Потребуется подтверждение по email",
                },
                sessions: {
                    name: "Сессии",
                },
            },
        },
        notFound: {
            name: "404",
        },
    },
    api: {
        ERR_NETWORK: "Нет подключения к сети. Попробуйте позже.",
        FALLBACK_ERR: "Упс! Что-то пошло не так, попробуйте позже",
        FORBIDDEN: "Недостаточно прав",
        UNAUTHORIZED: "Вы не авторизованы! войдите в аккаунт",
        NOT_FOUND: "Ошибка 404",
        ABORT_ERROR: "Запрос отменено",
        auth: "Ошибка аутентификации, перезагрузите страницу или войдите заново в аккаунт",
    },
    feedback: {
        empty: {
            title: "Тут пока что пусто",
        },
        error: {
            network: {
                title: "Упс!",
                subtitle: "Нет подключения к сети.",
                reload: "перезагрузить",
            },
            fallback: {
                title: "Упс!",
                subtitle: "Что-то пошло не так",
                reload: "перезагрузить",
            },
            resetToken: {
                title: "Упс!",
                subtitle: "Что-то пошло не так",
            },
            activate: {
                title: "Упс!",
                subtitle: "Что-то пошло не так",
                reload: "отправить письмо",
            },
            forbidden: {
                title: "Упс!",
                subtitle: "Недостаточно прав",
                reload: "перезагрузить",
            },
            auth: {
                title: "Упс!",
                subtitle: "Не удалось провести аутентификацию",
                reload: "Запросить данные заново",
            },
            unauthorized: {
                title: "Упс!",
                subtitle: "вы не авторизованы",
                reload: "Запросить данные заново",
            },
        },
    },
    features: {
        theme: {
            name: "Тема",
        },
        language: {
            name: "Язык",
        },
        logout: {
            name: "Выйти",
            error: "Не удалось выйти с аккаунта! Попробуйте позже",
            success: "Вы удачно вышли с аккаунта",
        },
        logoutErr: {
            name: "Сбросить сессию",
            error: "Не удалось сбросить сессию! Попробуйте позже",
            success: "Вы удачно сбросили сессию",
        },
        activate: {
            name: "Отправить письмо",
            error: {
                alreadySend:
                    "Письмо с ссылкой уже было отправлено на почту. Время действия ссылки: {time}",
                alreadyActive: "Пользователь уже активирован",
                blocked: "Ваш аккаунт заблокирован.",
            },
            success: {
                sendSuccess:
                    "Письмо с ссылкой было отправлено на почту. Время действия ссылки: {time}",
            },
        },
        changePassword: {
            success: "Вы удачно поменяли пароль! Авторизуйтесь заново",
            blocked: "Смена пароля запрещена. Повторите через: {time}",
            step1: "Введите пароли",
            step2: "Подтвердите по email",
            hint: "Код отправлен на {email}. Время действия кода: {time}",
            cancel: "Отменить",
            changeCooldown:
                "Следующий запрос смены пароля доступен через: {time}",
            resend: {
                name: "Повторно",
                cooldown: "Повторно через: {time}",
                limit: "Исчерпаны попытки повторной отправки кода",
            },
            code: {
                invalid: "Неверный код. Осталось попыток: {count}",
                blocked:
                    "Неверный код. Смена пароля запрещена. Повторите через: {time}",
            },
        },
        avatar: {
            change: "Изменить",
            upload: "Добавить",
            delete: "Удалить",
        },
    },

    mail: {
        resetPassword: {
            title: "Восстановление пароля",
            text: "Восстановление пароля",
            button: "Восстановить пароль",
            expires: "Время действия ссылки: {time}",
        },
        activate: {
            title: "Активация аккаунта",
            text: "Активация аккаунта",
            button: "Активировать аккаунт",
            expires: "Время действия ссылки: {time}",
        },
        changePassword: {
            subject: "Смена пароля",
            title: "Подтверждение смены пароля",
            description: "Введите этот код для подтверждения смены пароля:",
            expires: "Код действителен: {time}",
            ignore: "Если вы не запрашивали смену пароля — проигнорируйте это письмо.",
        },
        adminInvitation: {
            subject: "Приглашение администратора",
            title: "Вас приглашают стать администратором",
            description:
                "Нажмите на кнопку ниже, чтобы принять приглашение и создать учётную запись:",
            button: "Принять приглашение",
            expires: "Ссылка действительна: {time}",
            ignore: "Если вы не ожидали этого приглашения — проигнорируйте это письмо.",
        },
    },
    components: {
        sessionList: {
            currentSession: "Текущая сессия",
            otherSessions: "Другие сессии · {count}",
            thisDevice: "Это устройство",
            revokeSession: "Завершить сессию",
            revokeSuccess: "Сессия удачно завершена",
            empty: "Активных сессий не найдено",
        },
        confirmDialog: {
            title: "Подтвердите действие",
        },
    },
    tasks: {
        type: {
            GENERATE_DATASET_IMAGES: "Генерация фото",
            TRAIN_LORA: "Обучение LoRA",
            DESCRIBE_DATASET_IMAGES: "Описание фото",
            DEMO: "Тестовая задача",
        },
        status: {
            QUEUED: "В очереди",
            RUNNING: "Выполняется",
            SUCCEEDED: "Готово",
            FAILED: "Ошибка",
            CANCELLED: "Отменена",
            INTERRUPTED: "Прервана",
        },
        stage: {
            checking: "Проверка модели и движка",
            generating: "Фото {current} из {total}",
            generatingStep: "Фото {current} из {total} · шаг {step}/{steps}",
            describing: "Фото {current} из {total} · описываю",
            engineWaiting: "ComfyUI не отвечает · жду, проверяю сам",
            resuming: "Продолжаю после перезапуска сервера",
            preparing: "Подготовка",
            step: "Шаг {current} из {total}",
            trainingUpload: "Загружаю набор в AI-Toolkit: {current} из {total}",
            trainingQueued: "Ждёт своей очереди в AI-Toolkit",
            trainingStarting: "AI-Toolkit готовит обучение: {info}",
            training: "Шаг {step} из {total}",
            trainingSpeed: "Шаг {step} из {total} · {speed}",
            trainingResuming:
                "Продолжаю обучение с последнего чекпоинта (был шаг {step})",
            trainingStopping:
                "Останавливаю — AI-Toolkit сохраняет последний чекпоинт",
            trainerWaiting:
                "AI-Toolkit не отвечает · жду, проверяю сам; вернётся — обучение продолжится с последнего чекпоинта",
        },
        settingsChange: {
            item: "{label}: было {was}, сейчас {now}",
            on: "вкл",
            off: "выкл",
        },
        error: {
            engineRestarted:
                "ComfyUI перезапускали посреди работы, задание потерялось дважды — повторите генерацию",
            engineOffline:
                "ComfyUI не отвечает — запустите его и повторите задачу",
            engineOfflineStart:
                "ComfyUI не отвечает — запустите его и нажмите ещё раз",
            nodeMissingStart:
                "В ComfyUI не установлен узел «{node}» — он нужен этой модели. Установите его и перезапустите ComfyUI",
            someFailed:
                "Не все фото получились — причина у каждого фото; «Продолжить» повторит только их",
            loraMissing:
                "В ComfyUI нет файла выбранной LoRA — какой, видно под значком ошибки. Положите файл в папку LoRA на GPU-машине и нажмите «Продолжить»",
            nodeMissing:
                "В ComfyUI не установлен узел, нужный этой модели — какой, видно под значком ошибки. Установите его и перезапустите ComfyUI",
            workflowRejected:
                "ComfyUI отклонил задание (не хватает файла модели или значение не подходит) — подробности под значком ошибки",
            modelUnavailable:
                "Модель недоступна: выключена или не подключена к ComfyUI",
            settingsChanged:
                "Нельзя повторить: изменились настройки модели — {changes}. Запустите заново из формы — в «Настроить» видны текущие значения",
            filesMissing:
                "Для настройки «{setting}» нужны файлы, которых нет в ComfyUI — скачайте их или выключите настройку",
            weightsMissing:
                "Версия весов «{weights}» не скачана в ComfyUI — скачайте файлы или выберите другую версию на странице модели",
            datasetGone: "Набор удалён — генерация остановлена",
            datasetFull:
                "Набор заполнен — генерация остановлена, готовые фото сохранены",
            noImages: "ComfyUI закончил работу, но не вернул картинку",
            referenceGone:
                "Фото-референс удалили — «Дополнить» остановлено, готовые фото сохранены",
            noText: "ComfyUI закончил работу, но не вернул текст описания",
            nothingToDescribe:
                "Описывать нечего: у всех выбранных фото уже есть подпись",
            notSkippable: "Эту задачу нельзя менять по элементам",
            nothingToRetry: "Повторять нечего: все фото сделаны или отменены",
            interrupted:
                "Задача прервана: исполнитель остановился посреди работы. Её можно продолжить или повторить.",
            crashLoop:
                "Задача несколько раз подряд теряла исполнителя (процесс падал на ней) — остановлена. Устраните причину (подробности под значком ошибки) и нажмите «Продолжить».",
            notResumable: "Эту задачу нельзя продолжить",
            unknownType: "Неизвестный тип задачи",
            invalidParams: "Неверные параметры задачи",
            queueUnavailable:
                "Очередь задач недоступна (Redis). Попробуйте позже.",
            failed: "Не удалось выполнить задачу",
            demoFail:
                "Тестовая ошибка: «Демо» упала на середине, как и просили",
            notActive: "Задача уже завершена",
            notRetryable: "Эту задачу нельзя повторить",
            trainerOfflineStart:
                "AI-Toolkit не отвечает — запустите его (./run_mac.zsh) и нажмите ещё раз",
            trainerOffline:
                "AI-Toolkit долго не отвечает — обучение остановлено у нас; если он снова запущен, проверьте задачу в его интерфейсе",
            trainingModelGone: "LoRA удалили — обучение отменено",
            trainingNoImages:
                "В наборе не осталось фото (их удалили) — учить не на чем",
            trainingNotConnected:
                "Для этой базовой модели обучение LoRA не подключено",
            trainingFailed:
                "Обучение упало в AI-Toolkit — причина и хвост его лога под значком ошибки; готовые чекпоинты сохранены",
            trainingLost:
                "Задача обучения пропала из AI-Toolkit (её удалили там) — версия отмечена как ошибка",
        },
        notify: {
            SUCCEEDED: "«{type}» — готово",
            FAILED: "«{type}» — ошибка",
            INTERRUPTED: "«{type}» — прервана",
            open: "Открыть",
            details: "Подробнее",
            show: "Показать",
            generated: "{count} фото",
            described: "подписано {count}",
            trained: "версия v{version}",
        },
    },
    common: {
        cancel: "Отменить",
        update: "Редактировать",
        delete: "Удалить",
        deleteAll: "Удалить все",
        confirm: "Подтвердить",
        refresh: "Обновить",
        search: "Поиск",
        filters: "Фильтры",
        resetFilters: "Сбросить фильтры",
        sortNewest: "Сначала новые",
        sortOldest: "Сначала старые",
        sidebar: {
            collapse: "Свернуть меню",
            expand: "Развернуть меню",
        },
        errorData: {
            button: "Подробности ошибки",
            title: "Подробности ошибки",
            copy: "Скопировать",
            copied: "Скопировано",
        },
    },
    uploader: {
        openQueue: "Открыть очередь загрузки",
        uploading: "Загрузка…",
        cancelAll: "Отменить все ({count})",
        queueTitle: "Очередь ({count})",
        errorsCount: "{count} ошибок",
        clear: "очистить",
        cancel: "Отменить",
        statusWaiting: "В очереди",
        statusDone: "Готово",
        statusError: "Ошибка",
        statusCancelled: "Отменено",
        summaryUploading: "Загружается {active} из {total}",
        summaryDone: "Готово · {done}",
        summaryPartial: "{done} из {total} · {errors} ошибок",
        summaryProgress: "~{progress}% · осталось {waiting} в очереди",
        summaryOpenHint: "нажмите, чтобы открыть",
    },
    video: {
        uploader: {
            trigger: "Загрузить видео",
            drawerTitle: "Загрузка видео",
            dropActive: "Отпустите для загрузки",
            dropIdle: "Перетащите видео или нажмите",
            multipleFiles: "несколько файлов",
            uploadSuccess: "{name} загружено",
        },
        control: {
            add: "Вставить",
            delete: "Удалить",
            deleteConfirm: "Удалить видео?",
            deleteSuccess: "Видео удалено",
            deleteAll: "Удалить все",
            deleteAllConfirm: "Удалить все видео?",
        },
    },
    image: {
        uploader: {
            trigger: "Загрузить изображение",
            drawerTitle: "Загрузка изображений",
            dropActive: "Отпустите для загрузки",
            dropIdle: "Перетащите изображение или нажмите",
            multipleFiles: "несколько файлов",
            uploadSuccess: "{name} загружено",
        },
        control: {
            add: "Вставить",
            delete: "Удалить",
            deleteConfirm: "Удалить изображение?",
            deleteSuccess: "Изображение удалено",
            deleteAll: "Удалить все",
            deleteAllConfirm: "Удалить все изображения?",
        },
    },
};

export type MessageStructure = typeof ru;

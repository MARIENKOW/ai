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
    DATASET_MAX_IMAGES,
    GENERATE_MAX_COUNT,
    GENERATE_PROMPT_MAX_LENGTH,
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
            promptRequired: "Опишите, что сгенерировать",
            promptTooLong: `максимум ${GENERATE_PROMPT_MAX_LENGTH} символов`,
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
            reserveLocked: "Запас нельзя переименовать или удалить",
            sameDataset: "Фото уже в этом наборе",
            full: `В наборе максимум ${DATASET_MAX_IMAGES} фото`,
            caption: {
                max: `максимум ${DATASET_CAPTION_MAX_LENGTH} символов`,
            },
        },
        appearance: {
            textMax: `максимум ${APPEARANCE_TEXT_MAX} символов`,
            ageMin: `не младше ${APPEARANCE_AGE_MIN} лет`,
            ageMax: `не старше ${APPEARANCE_AGE_MAX} лет`,
        },
        personaModel: {
            triggerWord: {
                invalid: "латиница, цифры и «_», от 3 до 32 символов, начинается с буквы",
            },
            baseModel: {
                unavailable: "Базовая модель недоступна",
                mismatch: "Эта базовая модель не подходит для выбранного назначения",
                locked: "Модель уже обучалась — базовую модель сменить нельзя",
            },
            dataset: {
                notFound: "Набор не найден",
            },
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
            placeholder: "Здесь скоро появится генерация",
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
                name: "Задачи",
                subtitle: "Всё долгое — генерация, подписи, обучение — выполняется задачами: их видно, можно отменить и повторить.",
                empty: "Задач пока нет",
                emptyFiltered: "Нет задач с таким статусом",
                filter: {
                    all: "Все",
                    active: "В работе",
                    SUCCEEDED: "Готовые",
                    FAILED: "С ошибкой",
                    CANCELLED: "Отменённые",
                    INTERRUPTED: "Прерванные",
                },
                actions: {
                    cancel: "Отменить",
                    retry: "Повторить",
                    cancelTitle: "Отменить задачу?",
                    cancelHint: "То, что уже успело сделаться, сохранится.",
                },
                card: {
                    created: "Создана {time}",
                    finished: "Завершена {time}",
                    took: "Заняла {duration}",
                    attempt: "Попытка {count}",
                    cancelling: "Отменяется…",
                    retryOf: "повтор",
                    live: "Обновляется вживую",
                    offline: "Нет связи — обновления на паузе",
                },
                demo: {
                    button: "Тестовая задача",
                    title: "Запустить тестовую задачу",
                    hint: "Проверка системы задач без видеокарты: прогресс, отмена, ошибка, прерывание при перезапуске.",
                    duration: "Длительность, сек",
                    fail: "Упасть на середине (проверить ошибку)",
                    run: "Запустить",
                },
                indicator: {
                    active: "Задач в работе: {count}",
                    none: "Нет активных задач",
                    all: "Все задачи",
                },
                feedback: {
                    cancelRequested: "Отмена запрошена",
                    retried: "Задача запущена заново",
                    demoStarted: "Тестовая задача запущена",
                },
            },
            personas: {
                name: "Персоны",
                empty: "Персон пока нет",
                emptyHint: "Персона — это персонаж: внешность, наборы фото и модели.",
                createFirst: "Создать первую",
                datasets: "Наборы: {count}",
                models: "Модели: {count}",
                copy: "копия",
                owner: "Админ: {email}",
                noNote: "Без заметки",
                photos: {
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
                        tooMany: "Для «Дополнить» выберите не больше {max} фото",
                        fromPhoto: "Дополнить по этому фото",
                        prompt: "Что сделать: новая сцена, поза, одежда",
                        promptHint:
                            "Например: «в полный рост в осеннем парке, в бежевом пальто, вечерний свет». Сайт сам добавит «та же персона, что на фото» и просьбу сохранить лицо и фигуру",
                        references: "По фото · {count}",
                        referencesHint:
                            "Лицо и фигура берутся отсюда. Размер нового фото — как у первого (выделено). Лучше всего: чёткое лицо крупно + фото в полный рост",
                        submit: "Дополнить",
                        started: "«Дополнить» запущено — фото появятся в наборе по мере готовности",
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
                        started: "Подписи запущены — появятся на фото по мере готовности",
                        describing: "Подписываю это фото…",
                        cardTitle: "Подписи · {mode}",
                        trigger: {
                            busy: "Подписываю · {done} из {total}",
                            partial: "Подписано {done} из {total} · есть ошибки",
                            done: "Подписано · {done}",
                            open: "Открыть подписи",
                        },
                        queue: {
                            title: "Подписи",
                            status: {
                                SUCCEEDED: "Готово · подписано {done}",
                                FAILED: "Ошибка · подписано {done} из {total}",
                                CANCELLED: "Отменено · подписано {done}",
                                INTERRUPTED: "Прервано · подписано {done} из {total}",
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
                            prompt:
                                "Описание в стиле промпта (фразы + теги) — чтобы сгенерировать похожее фото",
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
                            partial: "Сгенерировано {done} из {total} · есть ошибки",
                            failedHint: "нажмите, чтобы посмотреть ошибку",
                            waiting: "ComfyUI не отвечает",
                            waitingHint:
                                "попытка {attempt} из {attempts} через {seconds} с",
                            waitingNow: "попытка {attempt} из {attempts}…",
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
                                INTERRUPTED: "Прервано · сделано {done} из {total}",
                            },
                            withCancelled: "{status} · отменено {count}",
                            waiting: "ComfyUI не отвечает",
                            waitingHint:
                                "Запустите ComfyUI — генерация продолжится сама. Не ответит и на последнюю попытку — будет ошибка, готовые фото останутся.",
                            probe: "Проверить сейчас",
                            probeFailed:
                                "ComfyUI пока не отвечает — попытки идут дальше",
                            probeOk: "ComfyUI ответил — продолжаю",
                            repeat: "Повторить",
                            repeatHint: "Ещё {count} фото с тем же промптом",
                            resuming: "Продолжаю после перезапуска сервера…",
                            retryMissing: "Доделать {count}",
                        },
                        lost: {
                            hint:
                                "Сервер, похоже, перезапускался — уже сделанные фото сохранены, генерация продолжится с того же места.",
                            autoIn: "Продолжу сам через {seconds} с",
                            soon: "Продолжаю вот-вот…",
                            check: "Проверить сейчас",
                            checkIn: "Проверить через {seconds} с",
                            alive: "Генерация жива — просто долго отвечала",
                        },
                        tile: {
                            queued: "в очереди",
                            starting: "запуск…",
                            step: "шаг {step}/{steps}",
                            saving: "сохраняю…",
                            remove: "Отменить это фото",
                        },
                        bar: {
                            title: "Генерация",
                            queued: "ждёт очереди — сейчас выполняется другая задача",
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
                            "Сцена, одежда, место, свет, ракурс — лучше по-английски. Внешность берётся из паспорта.",
                        count: "Сколько фото",
                        custom: "Своё",
                        size: "Размер",
                        sizes: {
                            portrait: "Портрет",
                            square: "Квадрат",
                            landscape: "Пейзаж",
                        },
                        target: "Куда положить",
                        passport: "Добавить паспорт внешности",
                        passportHint: "К промпту добавится: {prompt}",
                        passportEmpty:
                            "Паспорт не заполнен — заполните его на вкладке «Обзор», чтобы внешность была стабильнее",
                        model: "Модель",
                        noModels:
                            "Нет включённой модели для фото по тексту на этом железе",
                        openRegistry: "Базовые модели",
                        estimate: "≈ {time} на этом железе",
                        submit: "Сгенерировать",
                        started:
                            "Генерация запущена — фото появятся в наборе по мере готовности",
                        busy: "По набору идёт генерация — дождитесь её окончания или отмените на странице «Задачи»",
                        running: "Идёт генерация: {stage}",
                        generated: "Сгенерировано",
                        promptLabel: "Промпт",
                        details: "{model} · {width}×{height} · seed {seed}",
                    },
                    reserve: {
                        name: "Запас",
                        hint: "Фото «на потом»: не участвуют в обучении. Перетащите сюда лишние фото из набора или отсюда — в нужный набор.",
                        emptyTitle: "Запас пуст",
                        emptyHint: "Перетащите сюда фото из набора — они не потеряются и не попадут в обучение.",
                    },
                    move: {
                        to: "Переместить в…",
                        toReserve: "В запас",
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
                        sublabel: "JPG, PNG, WebP, AVIF, TIFF, HEIC · от {min} px · до {size}",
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
                        conflict: "Набор изменили в другом окне — данные обновлены",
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
                        marksHint: "Тату, родинки, пирсинг — по-английски, например: small tattoo on left wrist",
                        style: "Стиль по умолчанию",
                        styleHint: "Одежда, макияж — по-английски, например: minimal makeup, casual style",
                        extra: "Дополнительно",
                        customPrompt: "Своё описание",
                        customPromptHint: "Если заполнено — используется вместо собранного автоматически",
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
                    previewEmpty: "Заполните хотя бы одно поле — здесь появится описание",
                    copied: "Описание скопировано",
                    save: "Сохранить паспорт",
                    saved: "Паспорт сохранён",
                },
                modelsTab: {
                    title: "Модели",
                    create: "Новая модель",
                    edit: "Изменить модель",
                    empty: {
                        title: "Моделей пока нет",
                        hint: "Модель — это LoRA вашей персоны под конкретную базовую модель. Она обучается на наборе фото.",
                        create: "Создать первую",
                    },
                    purpose: {
                        label: "Назначение",
                        PHOTO: "Фото",
                        VIDEO: "Видео",
                    },
                    form: {
                        name: "Название",
                        note: "Заметка",
                        baseModel: "Базовая модель",
                        baseModelHint:
                            "После первого обучения сменить базовую модель будет нельзя: LoRA работает только со своей моделью.",
                        dataset: "Набор фото",
                        triggerWord: "Триггер-слово",
                        triggerWordHint:
                            "Редкое слово, к которому модель «привяжет» внешность. Его пишут в промпте, чтобы появилась персона. Пусто — придумаем сами.",
                        regenerate: "Сгенерировать заново",
                        noDatasets: "У персоны пока нет наборов фото. Сначала создайте набор и загрузите фото.",
                        openPhotos: "Открыть «Фото»",
                        noBaseModels: {
                            PHOTO: "Нет базовых моделей для обучения фото. Попросите SUPERADMIN включить такую модель в «Базовых моделях».",
                            VIDEO: "Пока нет базовых моделей для видео. Они появятся в реестре позже.",
                        },
                        openRegistry: "Открыть «Базовые модели»",
                        save: "Сохранить",
                    },
                    card: {
                        unavailable: "недоступна",
                        unavailableHint:
                            "Базовую модель выключили или она не запускается на этом железе",
                        noDataset: "Набор удалён — выберите другой",
                        photos: "{name} · {count} фото",
                        ready: "Готово к обучению",
                        notReady: {
                            dataset: "Выберите набор фото",
                            photos: "В наборе меньше {min} фото",
                            base: "Базовая модель недоступна",
                        },
                        train: "Обучить",
                        copyTrigger: "Скопировать",
                        copied: "Скопировано",
                        trainSoon: "Обучение появится на следующем этапе",
                    },
                    deleteWarning: "Модель будет удалена. Набор фото останется.",
                    feedback: {
                        created: "Модель «{name}» создана",
                        updated: "Модель сохранена",
                        deleted: "Модель удалена",
                    },
                },
                page: {
                    tabs: {
                        overview: "Обзор",
                        photos: "Фото",
                        models: "Модели",
                    },
                    notFound: "Персона не найдена или у вас нет к ней доступа",
                    backToList: "К списку персон",
                    avatar: "Аватар",
                    avatarHint: "Обложка персоны в списке. Квадрат, обрежется по центру.",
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
                    "Удалятся все фото, наборы и модели этой персоны. Отменить нельзя.",
                activeTasks:
                    "По персоне идут задачи. Дождитесь их окончания или отмените их во вкладке «Задачи».",
                feedback: {
                    created: "Персона «{name}» создана",
                    deleted: "Персона удалена",
                },
            },
            aiModels: {
                name: "Базовые модели",
                subtitle:
                    "Какие нейросети доступны на платформе. Выключенные модели не видны админам и не тратят ресурсы.",
                primary: "Основные",
                auxiliary: "Вспомогательные",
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
                hardware: {
                    title: "Это железо",
                    mac: "Mac",
                    nvidia: "NVIDIA",
                    macHint:
                        "Лёгкие модели работают, тяжёлые — экспериментально или недоступны. Полноценный режим — на NVIDIA.",
                    nvidiaHint:
                        "Полноценный режим: доступны все модели и обучение.",
                },
                status: {
                    ok: "Работает",
                    experimental: "Экспериментально",
                    unsupported: "Не поддерживается",
                    unsupportedHint: "Не запустится на этом железе",
                },
                speed: {
                    fast: "быстро",
                    medium: "средне",
                    slow: "медленно",
                },
                resources: {
                    vram: "≈{value} ГБ памяти",
                    disk: "≈{value} ГБ на диске",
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
                license: "Лицензия: {license}",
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
                deleteWarning: "Вместе с администратором будут удалены все его персоны ({count}) — фото, наборы и модели, а его задачи остановлены. Отменить нельзя.",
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
            engineWaiting:
                "ComfyUI не отвечает · попытка переподключения {attempt} из {attempts}",
            resuming: "Продолжаю после перезапуска сервера",
            preparing: "Подготовка",
            step: "Шаг {current} из {total}",
        },
        error: {
            engineRestarted: "ComfyUI перезапускали посреди работы, задание потерялось дважды — повторите генерацию",
            engineOffline: "ComfyUI не отвечает — запустите его и повторите задачу",
            engineOfflineStart:
                "ComfyUI не отвечает — запустите его и нажмите ещё раз",
            modelUnavailable: "Модель недоступна: выключена, не запускается на этом железе или не подключена к ComfyUI",
            datasetGone: "Набор удалён — генерация остановлена",
            datasetFull: "Набор заполнен — генерация остановлена, готовые фото сохранены",
            noImages: "ComfyUI закончил работу, но не вернул картинку",
            referenceGone: "Фото-референс удалили — «Дополнить» остановлено, готовые фото сохранены",
            noText: "ComfyUI закончил работу, но не вернул текст описания",
            nothingToDescribe: "Описывать нечего: у всех выбранных фото уже есть подпись",
            notSkippable: "Эту задачу нельзя менять по элементам",
            nothingToRetry: "Повторять нечего: все фото сделаны или отменены",
            interrupted: "Задача прервана: сервер перезапускался или упал. Её можно повторить.",
            unknownType: "Неизвестный тип задачи",
            invalidParams: "Неверные параметры задачи",
            queueUnavailable: "Очередь задач недоступна (Redis). Попробуйте позже.",
            failed: "Не удалось выполнить задачу",
            demoFail: "Тестовая ошибка: «Демо» упала на середине, как и просили",
            notActive: "Задача уже завершена",
            notRetryable: "Эту задачу нельзя повторить",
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

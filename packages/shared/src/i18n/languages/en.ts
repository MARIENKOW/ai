import { MessageStructure } from "./ru";
import {
    CHANGE_PASSWORD_OTP_LENGTH,
    EMAIL_MAX_LENGTH,
    PASSWORD_MAX_LENGTH,
    PASSWORD_MIN_LENGTH,
    AVATAR_CONFIG,
    BLOG_VIDEO_CONFIG,
    BLOG_IMAGE_CONFIG,
    BLOG_TITLE_MIN_LENGTH,
    BLOG_TITLE_MAX_LENGTH,
    BLOG_SUBTITLE_MIN_LENGTH,
    BLOG_SUBTITLE_MAX_LENGTH,
    BLOG_BODY_MIN_LENGTH,
    BLOG_BODY_MAX_LENGTH,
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

export const en: MessageStructure = {
    form: {
        password: {
            min: `minimum ${PASSWORD_MIN_LENGTH} characters`,
            max: `maximum ${PASSWORD_MAX_LENGTH} characters`,
            invalid: `Invalid password`,
            label: `Password`,
        },
        currentPassword: {
            min: `minimum ${PASSWORD_MIN_LENGTH} characters`,
            max: `maximum ${PASSWORD_MAX_LENGTH} characters`,
            invalid: `Invalid password`,
            label: `Current Password`,
        },
        newPassword: {
            min: `minimum ${PASSWORD_MIN_LENGTH} characters`,
            max: `maximum ${PASSWORD_MAX_LENGTH} characters`,
            sameAsCurrent: "New password must be different from current",
            label: `New Password`,
        },
        code: {
            length: `Code must be ${CHANGE_PASSWORD_OTP_LENGTH} digits`,
            digits: "Digits only",
            label: "Verification code",
        },
        file: {
            avatar: {
                tooLarge: `Maximum allowed file size: ${formatBytes(AVATAR_CONFIG.maxFileSizeBytes)}`,
            },
            blogVideo: {
                tooLarge: `Maximum allowed file size: ${formatBytes(BLOG_VIDEO_CONFIG.maxFileSizeBytes)}`,
            },
            blogImage: {
                tooLarge: `Maximum allowed file size: ${formatBytes(BLOG_IMAGE_CONFIG.maxFileSizeBytes)}`,
            },
            dataset: {
                tooLarge: `Maximum allowed file size: ${formatBytes(DATASET_IMAGE_CONFIG.maxFileSizeBytes)}`,
                tooSmall: `Photo is smaller than ${DATASET_IMAGE_MIN_SIDE} px on the short side`,
                tooMany: `You can upload up to ${DATASET_UPLOAD_MAX_FILES} photos at once`,
            },
            unsupportedType: "This format is not supported",
            unreadable: "Failed to read the file",
        },
        email: {
            max: `maximum ${EMAIL_MAX_LENGTH} characters`,
            invalid: `Invalid email format`,
            notFound: `Email not found`,
            unique: `Email must be unique`,
            label: `Email`,
        },
        rePassword: {
            label: `Repeat Password`,
            same: "Passwords do not match",
            min: `minimum ${PASSWORD_MIN_LENGTH} characters`,
            max: `maximum ${PASSWORD_MAX_LENGTH} characters`,
        },
        dropzone: {
            dropActive: "Drop the file",
            dropIdle: "Drag file here or click",
        },
        invitation: {
            note: {
                max: `maximum ${INVITATION_NOTE_MAX_LENGTH} characters`,
            },
        },
        generate: {
            loraUnavailable:
                "This LoRA can not be picked now: no file in ComfyUI, no checkpoint or it does not fit the model",
            lorasMax: "Too many LoRA at once",
            promptRequired: "Describe what to generate",
            countRange: `from 1 to ${GENERATE_MAX_COUNT}`,
            noModel: "No model for photo generation",
        },
        augment: {
            referencesRequired: "Select at least one photo",
            referencesMax: "No more than 4 photos at a time",
            noModel:
                "No model for “Augment” — enable FLUX 3 Image Klein or Fibo 2.0 Edit Turbo in “Base models”",
        },
        describe: {
            noModel:
                "No model for describing photos — enable Florence-2 PromptGen in “Base models”",
        },
        dataset: {
            sameDataset: "The photos are already in this set",
            caption: {
                max: `maximum ${DATASET_CAPTION_MAX_LENGTH} characters`,
            },
        },
        appearance: {
            textMax: `maximum ${APPEARANCE_TEXT_MAX} characters`,
            ageMin: `at least ${APPEARANCE_AGE_MIN} years`,
            ageMax: `at most ${APPEARANCE_AGE_MAX} years`,
        },
        modelLora: {
            tooLong: "Too long",
            strength: "Strength is 0 to 2",
            url: "Needs a link like https://…",
            file: {
                invalid:
                    "File name as in ComfyUI: “folder/file.safetensors”, no “..”",
                exists: "This LoRA is already added for this model",
            },
        },
        lora: {
            triggerWord: {
                invalid:
                    "Latin letters, digits and “_”, 3 to 32 characters, starting with a letter",
            },
            baseModel: {
                unavailable:
                    "Base model is unavailable: disabled, can't train LoRA or doesn't run on this hardware",
            },
            dataset: {
                notFound: "Set not found",
                tooFew: "Too few photos to train: need at least {min}, the set has {count}",
            },
            selectedStep: {
                notFound: "No such checkpoint",
            },
        },
        aiParams: {
            invalid: "The value is out of the allowed range",
            locked: "Locked — cannot be changed",
            unknown: "The model has no such setting",
            notDownloaded:
                "This weights version is not downloaded in ComfyUI — download the files first",
            filesMissing:
                "This needs files that are not in ComfyUI — download them first",
        },
        persona: {
            name: {
                max: `maximum ${PERSONA_NAME_MAX_LENGTH} characters`,
            },
            note: {
                max: `maximum ${PERSONA_NOTE_MAX_LENGTH} characters`,
            },
        },
        blog: {
            body: {
                min: `minimum ${BLOG_BODY_MIN_LENGTH} characters`,
                max: `maximum ${BLOG_BODY_MAX_LENGTH} characters`,
            },
            title: {
                label: "Title",
                min: `minimum ${BLOG_TITLE_MIN_LENGTH} characters`,
                max: `maximum ${BLOG_TITLE_MAX_LENGTH} characters`,
            },
            subtitle: {
                label: "Subtitle",
                min: `minimum ${BLOG_SUBTITLE_MIN_LENGTH} characters`,
                max: `maximum ${BLOG_SUBTITLE_MAX_LENGTH} characters`,
            },
        },
        optional: `*optional`,
        required: "Required field",
        submit: "Submit",
    },
    pages: {
        main: {
            name: "Home",
        },
        register: {
            name: "Register",
            feedback: {
                success: {
                    registerSuccess: "Registration successful!",
                    mailSend:
                        "Registration successful! Activation link has been sent to your email. Valid for: {time}",
                },
            },
            login: "Already have an account?",
        },
        login: {
            name: "Login",
            feedback: {
                success: {
                    loginSuccess: "Login successful!",
                },
                errors: {
                    notActive: "Account is not activated.",
                    blocked: "Your account has been blocked.",
                    passwordNotFound: `Password not set! Click: "{btn}"`,
                    sendMail: "Account is not activated. Send activation email",
                    expire: "Account is not activated. Activation link expired. Send a new email",
                    alreadySend:
                        "Account is not activated. Activation email already sent. Valid for: {time}",
                },
            },
            register: "Don't have an account?",
        },
        admin: {
            name: "Home",
            blog: {
                create: {
                    name: "Create",
                },
                name: "Blog",
                filter: {
                    short: {
                        all: "All",
                        yes: "Short",
                        no: "Not short",
                        label: "Short",
                    },
                    important: {
                        all: "All",
                        yes: "Important",
                        no: "Not important",
                        label: "Important",
                    },
                    dateFrom: "Date from",
                    dateTo: "Date to",
                },
                actions: {
                    main: "Main blog",
                    setMain: "Set as main",
                    unsetMain: "Remove from main",
                    toggleImportant: "Mark as important",
                    toggleImportantActive: "Remove important mark",
                    toggleShort: "Mark as short",
                    toggleShortActive: "Remove short mark",
                },
                feedback: {
                    update: "Post updated successfully",
                    create: "Post created successfully",
                    delete: "Post deleted successfully",
                    deleteAll: "All posts deleted",
                    setMain: "Blog set as main",
                    unsetMain: "Blog removed from main",
                    setImportant: "Blog marked as important",
                    unsetImportant: "Blog unmarked as important",
                    setShort: "Blog marked as short",
                    unsetShort: "Blog unmarked as short",
                    mediaImage: {
                        notFound:
                            "{count} image(s) not found or already deleted",
                        linkedToBlog:
                            "This image is used in a blog and cannot be deleted",
                        deleteAllSkipped:
                            "{count} image(s) were not deleted — used in blogs",
                        deleteSuccess: "Image deleted",
                        deleteAllSuccess: "All images deleted",
                    },
                    mediaVideo: {
                        notFound:
                            "{count} video(s) not found or already deleted",
                        linkedToBlog:
                            "This video is used in a blog and cannot be deleted",
                        deleteAllSkipped:
                            "{count} video(s) were not deleted — used in blogs",
                        deleteSuccess: "Video deleted",
                        deleteAllSuccess: "All videos deleted",
                    },
                },
            },
            settings: {
                name: "Settings",
                groups: {
                    account: "Account",
                    other: "Other",
                },
                profile: {
                    name: "Profile",
                },
                password: {
                    name: "Password",
                    subtitle: "Email confirmation required",
                },
                sessions: {
                    name: "Sessions",
                },
            },
            tasks: {
                card: {
                    created: "Created {time}",
                    cancelling: "Cancelling…",
                },
                indicator: {
                    active: "Active tasks: {count}",
                },
                feedback: {
                    cancelRequested: "Cancellation requested",
                    retried: "Task restarted",
                    resumed:
                        "Resuming — finished work stays, the rest is being done",
                },
            },
            personas: {
                /** “Shared folder” above persona pages: photos without a persona */
                sharedPhotos: {
                    title: "Shared folder",
                    empty:
                        "Empty — drag photos here from a set to take them to another persona",
                    dragHere: "Drag here — the photos become shared",
                    dropHere: "Release — the photos move to the shared folder",
                    expand: "Expand",
                    collapse: "Collapse",
                    moved: "Moved to the shared folder: {count}",
                    openPhotosTab:
                        "To move into a set, open the persona's “Photos” tab",
                },
                name: "Personas",
                empty: "No personas yet",
                emptyHint:
                    "A persona is a character: appearance, photo sets and LoRA.",
                createFirst: "Create the first one",
                datasets: "Sets: {count}",
                loras: "LoRA: {count}",
                copy: "copy",
                owner: "Admin: {email}",
                noNote: "No note",
                photos: {
                    loras: {
                        title: "LoRA",
                        add: "Add LoRA",
                        none: "No LoRA",
                        trained: "Trained on the site · {persona}",
                        shared: "Shared LoRA",
                        unknown: "LoRA not found",
                        remove: "Remove",
                        strength: "Strength",
                        notForModel:
                            "Does not fit the selected model — remove it or change the model",
                        reason: {
                            noFile: "File not in ComfyUI — can't be picked yet",
                            noCheckpoint: "No checkpoints yet",
                        },
                    },
                    trainingBusy:
                        "The set is waiting for LoRA training — photos are not uploaded to AI-Toolkit yet. Wait a couple of minutes or stop the training",
                    filter: {
                        all: "All · {count}",
                        uploaded: "Uploaded · {count}",
                        generated: "Generated · {count}",
                        dragHint:
                            "With a filter the order does not change — photos can only be dragged to another set",
                    },
                    augment: {
                        title: "Augment",
                        button: "Augment",
                        buttonHint:
                            "New photos of the same persona from the selected ones: other poses, places, outfits",
                        tooMany:
                            "Select no more than {max} photos for “Augment”",
                        fromPhoto: "Augment from this photo",
                        prompt: "What to do: new scene, pose, outfit",
                        promptHint:
                            "For example: “full body in an autumn park, in a beige coat, evening light”. The site adds “the same person as in the photo” and a request to keep the face and figure",
                        references: "From photos · {count}",
                        referencesHint:
                            "The face and figure are taken from here. The new photo has the size of the first one (highlighted). Best: a clear close-up face + a full-body photo",
                        submit: "Augment",
                        started:
                            "“Augment” started — photos will appear in the set as they are ready",
                        noModels:
                            "No model for “Augment”. Enable FLUX 3 Image Klein or Fibo 2.0 Edit Turbo in “Base models”.",
                        augmented: "Augmented",
                        byPhotos: "From photos · {count}",
                    },
                    captionRun: {
                        button: "Caption photos",
                        buttonHint:
                            "Captions for the set's photos for training — Florence-2, one photo at a time",
                        selected: "Caption",
                        title: "Caption photos",
                        scopeMissing: "Only without a caption · {count}",
                        scopeAll: "All photos · {count}",
                        scopeAllHint: "Existing captions will be replaced",
                        manualWarning:
                            "{count} captions were written or edited by hand — they will be replaced too",
                        nothing:
                            "All photos already have a caption. Choose “All photos” to replace them.",
                        mode: "Mode",
                        submit: "Caption · {count}",
                        started:
                            "Captioning started — captions appear on photos as they are ready",
                        describing: "Captioning this photo…",
                        trigger: {
                            busy: "Captioning · {done} of {total}",
                            partial:
                                "Captioned {done} of {total} · with errors",
                            done: "Captioned · {done}",
                            open: "Open captions",
                        },
                        queue: {
                            title: "Captions",
                            status: {
                                SUCCEEDED: "Done · captioned {done}",
                                FAILED: "Failed · captioned {done} of {total}",
                                CANCELLED: "Cancelled · captioned {done}",
                                INTERRUPTED:
                                    "Interrupted · captioned {done} of {total}",
                            },
                        },
                        bar: {
                            progress: "Captioned {done} of {total}",
                        },
                    },
                    describe: {
                        title: "Describe photo",
                        modes: {
                            caption: "Caption",
                            prompt: "Prompt",
                        },
                        modeHint: {
                            caption:
                                "Detailed description in plain sentences — for the photo caption and persona training",
                            prompt: "Prompt-style description (phrases + tags) — to generate a similar photo",
                        },
                        run: "Describe",
                        again: "Describe again",
                        running: "Describing the photo…",
                        firstRunHint:
                            "The first run after starting ComfyUI loads the model into memory — slower, then fast",
                        cancel: "Cancel",
                        result: "Description · {mode}",
                        copy: "Copy",
                        copied: "Description copied",
                        copyFailed: "Could not copy",
                        generate: "Generate from description",
                        saveCaption: "Save as caption",
                        sameAsCaption: "This is already the photo caption",
                        overwriteTitle: "Replace the photo caption?",
                        overwriteHint:
                            "The photo already has a caption — it will be replaced with the description.",
                        auto: "Auto caption · {model}",
                        autoHint:
                            "Made automatically ({mode}). Edit and save it to make it a regular caption.",
                    },
                    generate: {
                        trigger: {
                            busy: "Generating · {done} of {total}",
                            done: "Generated · {done}",
                            partial:
                                "Generated {done} of {total} · with errors",
                            failedHint: "click to see the error",
                            waiting: "ComfyUI is not responding",
                            waitingHint:
                                "since {time} · next check in {seconds} s",
                            waitingNow: "since {time} · checking…",
                            lost: "Lost connection to the generation",
                            open: "Open generation",
                        },
                        queue: {
                            title: "Generation",
                            photo: "Photo {n}",
                            skipped: "cancelled",
                            missed: "not made",
                            dismiss: "Remove from list",
                            status: {
                                SUCCEEDED: "Done · {done} photos",
                                FAILED: "Failed · made {done} of {total}",
                                CANCELLED: "Cancelled · made {done}",
                                INTERRUPTED:
                                    "Interrupted · made {done} of {total}",
                            },
                            withCancelled: "{status} · cancelled {count}",
                            waiting: "ComfyUI is not responding",
                            waitingHint:
                                "Nothing is lost: the site keeps checking ComfyUI and, as soon as it answers, picks up what is ready and continues. You can wait as long as you like — or stop.",
                            probe: "Check now",
                            probeFailed:
                                "ComfyUI is still not responding — attempts continue",
                            probeOk: "ComfyUI is back — continuing",
                            repeat: "Repeat",
                            repeatHint:
                                "Open generation with the same settings · {count} photos",
                            resuming: "Resuming after a server restart…",
                            retryMissing: "Finish {count}",
                            resume: "Resume · {count}",
                            resumeHint:
                                "The same task: finished photos stay, {count} more will be made",
                        },
                        noWorker: {
                            title: "No task worker is running",
                            short: "tasks are waiting for it to start",
                            hint: "The process that runs tasks is not started or has crashed. The task is not lost: as soon as it starts, it continues from where it stopped. Start the site (pnpm dev) or the worker container.",
                            lastSeen: "Last seen {time}",
                        },
                        lost: {
                            hint: "The task worker stopped responding (the process crashed) — finished photos are saved, generation will continue from where it stopped.",
                            autoIn: "Resuming by itself in {seconds} s",
                            soon: "Resuming any moment…",
                            check: "Check now",
                            checkIn: "Check in {seconds} s",
                            alive: "Generation is alive — it was just slow to respond",
                        },
                        tile: {
                            failed: "error",
                            queued: "queued",
                            starting: "starting…",
                            step: "step {step}/{steps}",
                            saving: "saving…",
                            remove: "Cancel this photo",
                        },
                        bar: {
                            title: "Generating",
                            queued: "waiting — another task is running now",
                            queuedAhead: "queued · tasks ahead: {count}",
                            preparing: "preparing…",
                            progress: "{done} of {total}",
                            eta: "≈ {time} left",
                            cancelAll: "Cancel all",
                            cancelTitle: "Stop generation?",
                            cancelHint:
                                "Finished photos stay in the set, the rest will not be made.",
                        },
                        button: "Generate",
                        title: "Generate photos",
                        prompt: "What is in the photo",
                        negative: "Negative prompt",
                        negativeHint:
                            "What must not be in the photo: blurry, extra fingers, watermark…",
                        promptHint:
                            "Scene, clothes, place, light, angle — preferably in English.",
                        count: "How many photos",
                        custom: "Custom",
                        size: "Size",
                        sizes: {
                            portrait: "Portrait",
                            square: "Square",
                            landscape: "Landscape",
                        },
                        target: "Where to put",
                        model: "Model",
                        noModels:
                            "No enabled text-to-photo model on this hardware",
                        openRegistry: "Base models",
                        submit: "Generate",
                        started:
                            "Generation started — photos will appear in the set as they are ready",
                        busy: "Generation is running for this set — wait for it to finish or cancel it on the Tasks page",
                        running: "Generating: {stage}",
                        generated: "Generated",
                        mySettings: "My settings for this model",
                        settingsUsed: "Model settings",
                        info: {
                            model: "Model",
                            size: "Size",
                            seed: "Seed",
                            fullPrompt: "Full prompt",
                            fullPromptHint: "As sent to the model",
                            loras: "LoRA",
                            noLoras: "No LoRA",
                            loraModel: "uploaded",
                            loraPersona: "trained",
                            strength: "strength {value}",
                            settings: "Settings",
                            copy: "Copy",
                            copied: "Copied",
                            launchTitle: "Run settings",
                            sizeByReference:
                                "same as the first reference photo",
                            seedLater:
                                "each photo has its own — shown on the finished photo",
                        },
                        promptLabel: "Prompt",
                        details: "{model} · {width}×{height} · seed {seed}",
                    },
                    repeat: {
                        modelMissing:
                            "Model “{model}” is missing or not connected — “{chosen}” selected",
                        modelMissingNone:
                            "Model “{model}” is missing or not connected, and there is no other suitable one",
                        loraGone:
                            "LoRA “{lora}” no longer exists or doesn't fit “{model}” — removed",
                        loraNoFile: "LoRA “{lora}”: no file in ComfyUI — removed",
                        loraNoCheckpoint:
                            "LoRA “{lora}”: no ready checkpoints — removed",
                        referencesGone:
                            "The reference photos are no longer in this set — it will be a regular text generation",
                        referencesMissing:
                            "Reference photos no longer in the set: {count} — the rest will be used",
                        setting: {
                            locked: "“{setting}”: locked by a superadmin — {used} instead of {value}",
                            invalid:
                                "“{setting}”: {value} is no longer allowed — {used} will be used",
                            missing:
                                "Weights version “{value}” is missing or not downloaded — “{used}” will be used",
                        },
                    },
                    move: {
                        to: "Move to…",
                        dropHere: "Move here",
                        moved: "Photos moved: {count} → “{name}”",
                        dragging: "Photos: {count}",
                    },
                    sets: "Sets",
                    newSet: "New set",
                    defaultSetName: "Main",
                    setName: "Set name",
                    rename: "Rename",
                    edit: "Edit set",
                    setNote: "Note",
                    save: "Save",
                    deleteSet: "Delete set",
                    deleteSetWarning:
                        "All photos of the set ({count}) will be deleted. Persona models stay, but without a set.",
                    photosCount: "{count} photos",
                    progress: {
                        label: "{count} of 25–40",
                        few: "Too few for training",
                        ok: "Trainable, but more is better",
                        good: "Great set size",
                        many: "More is not better: keep the best ones",
                    },
                    upload: {
                        idle: "Drop photos here or click",
                        active: "Release to upload",
                        sublabel:
                            "JPG, PNG, WebP, AVIF, TIFF, HEIC · from {min} px · up to {size}",
                        trigger: "Photo upload",
                        queue: "Upload queue",
                        done: "Uploaded: {name}",
                    },
                    empty: {
                        title: "No photos in this set yet",
                        hint: "Upload 25–40 photos of one appearance — they will train the persona model.",
                    },
                    noSets: {
                        title: "No sets yet",
                        hint: "A set is photos of one appearance. The persona model is trained on it.",
                        create: "Create the first set",
                    },
                    caption: {
                        label: "Caption",
                        placeholder:
                            "What is in the photo: clothes, place, light, angle. Do not describe the appearance — the model will learn it.",
                        has: "Has caption",
                        none: "No caption",
                        save: "Save caption",
                        saved: "Caption saved",
                    },
                    viewer: {
                        original: "Original: {width}×{height}",
                        train: "For training: {width}×{height}",
                        position: "{index} of {total}",
                        delete: "Delete photo",
                        makeCover: "Make persona cover",
                        coverSet: "Persona cover updated",
                        deleteTitle: "Delete this photo?",
                        prev: "Previous",
                        next: "Next",
                        close: "Close",
                        cancelPending: "Cancel this photo",
                    },
                    selection: {
                        selected: "Selected: {count}",
                        select: "Select",
                        delete: "Delete",
                        clear: "Clear selection",
                        deleteTitle: "Delete selected photos ({count})?",
                    },
                    drag: "Drag to reorder",
                    tips: {
                        title: "How to build a good set",
                        tip1: "25–40 photos of one person — no other people in the frame",
                        tip2: "Different angles: front, three-quarter, profile, close-up and full body",
                        tip3: "Different light, backgrounds and clothes — the model separates the look from the rest",
                        tip4: "Face clearly visible and in focus: no glasses, masks or harsh shadows",
                        tip5: "No filters, heavy retouching or text",
                    },
                    feedback: {
                        setCreated: "Set created",
                        setRenamed: "Set saved",
                        setDeleted: "Set deleted",
                        deleted: "Photo deleted",
                        deletedMany: "Photos deleted: {count}",
                        conflict:
                            "The set was changed in another window — data refreshed",
                    },
                },
                appearance: {
                    title: "Appearance passport",
                    hint: "The persona's permanent traits. Inserted into the prompt when generating photos and tell the captioner what not to describe.",
                    empty: "—",
                    fields: {
                        gender: "Gender",
                        age: "Apparent age",
                        look: "Look",
                        hairColor: "Hair color",
                        hairLength: "Hair length",
                        hairType: "Hair type",
                        eyeColor: "Eye color",
                        skinTone: "Skin tone",
                        freckles: "Freckles",
                        body: "Body type",
                        marks: "Distinctive marks",
                        marksHint:
                            "Tattoos, moles, piercings — in English, e.g. small tattoo on left wrist",
                        style: "Default style",
                        styleHint:
                            "Clothes, makeup — in English, e.g. minimal makeup, casual style",
                        extra: "Extra",
                        customPrompt: "Custom description",
                        customPromptHint:
                            "If filled in, it is used instead of the automatic one",
                    },
                    options: {
                        gender: { female: "Woman", male: "Man" },
                        look: {
                            european: "European",
                            slavic: "Slavic",
                            east_asian: "East Asian",
                            south_asian: "South Asian",
                            latin: "Latin",
                            african: "African",
                            middle_eastern: "Middle Eastern",
                            mixed: "Mixed",
                        },
                        hairColor: {
                            black: "Black",
                            dark_brown: "Dark brown",
                            light_brown: "Light brown",
                            blonde: "Blonde",
                            platinum: "Platinum blonde",
                            red: "Red",
                            auburn: "Auburn",
                            gray: "Gray",
                            pink: "Pink",
                            blue: "Blue",
                        },
                        hairLength: {
                            buzz: "Buzz cut",
                            short: "Short",
                            shoulder: "Shoulder-length",
                            long: "Long",
                            very_long: "Very long",
                        },
                        hairType: {
                            straight: "Straight",
                            wavy: "Wavy",
                            curly: "Curly",
                            coily: "Coily",
                        },
                        eyeColor: {
                            brown: "Brown",
                            hazel: "Hazel",
                            green: "Green",
                            blue: "Blue",
                            gray: "Gray",
                        },
                        skinTone: {
                            fair: "Fair",
                            light: "Light",
                            medium: "Medium",
                            olive: "Olive",
                            tan: "Tanned",
                            brown: "Brown",
                            dark: "Dark",
                        },
                        body: {
                            slim: "Slim",
                            athletic: "Athletic",
                            average: "Average",
                            curvy: "Curvy",
                            muscular: "Muscular",
                            plus_size: "Plus-size",
                        },
                    },
                    preview: "How it goes into the prompt",
                    previewEmpty:
                        "Fill in at least one field — the description will appear here",
                    copied: "Description copied",
                    save: "Save passport",
                    saved: "Passport saved",
                },
                lorasTab: {
                    title: "LoRA",
                    create: "Train LoRA",
                    empty: {
                        title: "No LoRA yet",
                        hint: "A LoRA remembers the persona's look for generation. Pick a base model and a photo set — training runs by itself, checkpoints and test photos appear along the way.",
                        create: "Train the first one",
                    },
                    form: {
                        title: "Train LoRA",
                        name: "Name",
                        note: "Note",
                        baseModel: "Base model",
                        baseModelHint:
                            "A LoRA works only with the model it was trained on (and its relatives — e.g. Raw → Turbo).",
                        dataset: "Photo set",
                        datasetPhotos: "{name} · {count} photos",
                        triggerWord: "Trigger word",
                        triggerWordHint:
                            "A rare word the LoRA ties the look to. Put it in the prompt to get the persona. Empty — we'll make one up.",
                        regenerate: "Generate again",
                        noDatasets:
                            "The persona has no photo sets yet. Create a set and upload photos first.",
                        openPhotos: "Open “Photos”",
                        noBaseModels:
                            "No base models with LoRA training. Ask a SUPERADMIN to enable one in “Base models”.",
                        openRegistry: "Open “Base models”",
                        blocked: {
                            photos: "The set has fewer than {min} photos — add photos",
                            datasetBusy:
                                "Captioning or generation is running in the set — wait for it to finish",
                        },
                        settings: "Training settings",
                        settingsSummary:
                            "{steps} steps · checkpoint every {every} · test photos from step {start} · lr {lr} · rank {rank} · {resolution} px",
                        settingsNoSamples:
                            "{steps} steps · checkpoint every {every} · no test photos · lr {lr} · rank {rank} · {resolution} px",
                        samplesOnlyFinal:
                            "“Sample from step” ({start}) is not less than the step count ({steps}) — test photos only at the final step",
                        captions: "Captions",
                        captionsAll: "All {count} photos have captions",
                        captionsMissing:
                            "{missing} of {count} photos have no caption — only the trigger word goes to training for them",
                        captionsHint:
                            "For a persona LoRA, captions describe everything except the look: clothes, pose, background, light. The look is learned under the trigger word.",
                        captionsOpen: "Caption",
                        prompts: "Test prompts",
                        promptsHint:
                            "Test photos are made from them during training — pick the best checkpoint from the “step × prompt” grid. Include the trigger word.",
                        addPrompt: "Add prompt",
                        removePrompt: "Remove",
                        reset: "Reset to defaults",
                        time: "Training takes hours. If the connection drops or the computer turns off, it waits and continues from the last checkpoint. You can close the page — progress shows in the header.",
                        start: "Start training",
                    },
                    status: {
                        TRAINING: "Training",
                        READY: "Ready",
                        FAILED: "Failed",
                        CANCELLED: "Stopped",
                    },
                    card: {
                        facts: "{base} · {count} photos · {steps} steps · set “{dataset}”",
                        started: "started {time}",
                        finished: "finished {time}",
                        unavailable: "base model unavailable",
                        trigger: "Trigger word",
                        copyTrigger: "Copy",
                        copied: "Copied",
                        settings: "Training settings",
                        prompts: "Test prompts",
                        checkpoint: "Checkpoint — this is the LoRA",
                        last: "last",
                        step: "step {step}",
                        noCheckpoints: "No checkpoints yet",
                        selected: "Checkpoint selected",
                        samples: "Test photos",
                        samplesHint:
                            "Rows are test prompts, columns are steps. Look for the step that already looks right but without the “plastic” look and repeated poses. Click a step — it becomes your LoRA.",
                        noSamples: "No test photos yet",
                        stepColumn: "Step {step}",
                        pickStep: "Use step {step}",
                        noFileForStep: "No checkpoint at this step",
                        stop: "Stop",
                        stopConfirm: "Stop training?",
                        stopWarning:
                            "AI-Toolkit saves the last checkpoint; finished checkpoints and test photos stay. You can “Continue” later.",
                        resume: "Continue",
                        resumeHint:
                            "AI-Toolkit continues from the last saved checkpoint, finished checkpoints stay",
                        rename: "Rename",
                        renameTitle: "Name and note",
                        delete: "Delete",
                        deleteConfirm: "Delete “{name}”?",
                        deleteWarning:
                            "LoRA files, all checkpoints and test photos will be deleted. This can't be undone.",
                    },
                    reason: {
                        cancelled: "Stopped manually",
                        stoppedInTrainer: "Stopped in the AI-Toolkit interface",
                        notStarted:
                            "The training task ended before AI-Toolkit started training",
                    },
                    live: {
                        queued: "Waiting in the AI-Toolkit queue",
                        starting: "AI-Toolkit is preparing training: {info}",
                        running:
                            "Running in AI-Toolkit: step {step} of {total}",
                        runningSpeed:
                            "Running in AI-Toolkit: step {step} of {total} · {speed}",
                        stopping:
                            "Stopping — AI-Toolkit is saving the last checkpoint",
                        offline:
                            "AI-Toolkit isn't responding — training state unknown. Start AI-Toolkit, the status updates by itself",
                        detached:
                            "The site task isn't watching the training right now — the status comes straight from AI-Toolkit, the page updates it by itself",
                        detachedRunning:
                            "But this job is still running in AI-Toolkit: step {step} of {total}",
                        detachedQueued:
                            "But this job is still in the AI-Toolkit queue — it will start by itself when the queue frees up",
                        detachedStopping:
                            "AI-Toolkit is still stopping this job — saving the last checkpoint",
                    },
                    outcome: {
                        failed: "Training failed",
                        cancelled: "Training stopped",
                        ready: "Training finished",
                        atStep: "reached step {step} of {total}",
                        kept: "Finished checkpoints and test photos are kept — you can use them",
                        nothing: "No checkpoints were made",
                        checkpoints: "checkpoints: {count}",
                        trainerMessage: "AI-Toolkit message: {info}",
                    },
                    errors: {
                        training: "The LoRA is still training — stop it first",
                        trainerOffline:
                            "AI-Toolkit isn't responding (the computer turned off or it was closed) — start it and try again",
                        datasetBusy:
                            "Captioning or generation is running in the set — wait for it to finish, or the LoRA learns from incomplete captions",
                    },
                    feedback: {
                        started: "Training started",
                        updated: "Saved",
                        deleted: "LoRA deleted",
                        stopped: "Training stopped",
                        stopping:
                            "Stopping — AI-Toolkit is saving the last checkpoint, the status updates by itself",
                    },
                },
                page: {
                    tabs: {
                        overview: "Overview",
                        photos: "Photos",
                        loras: "LoRA",
                    },
                    notFound: "Persona not found or you have no access to it",
                    backToList: "Back to personas",
                    avatar: "Avatar",
                    avatarHint:
                        "Persona cover in the list. Square, cropped to the center.",
                    details: "Details",
                    summary: "Summary",
                    createdAt: "Created",
                    updatedAt: "Updated",
                    save: "Save",
                    saved: "Changes saved",
                    conflict:
                        "The persona was changed in another window or by another administrator. Load fresh data and try again.",
                    reload: "Load fresh data",
                },
                filter: {
                    sortBy: "Sort by",
                    createdAt: "Date created",
                    updatedAt: "Date updated",
                    name: "Name",
                },
                form: {
                    title: "New persona",
                    name: "Name",
                    note: "Note",
                },
                actions: {
                    create: "Create",
                    delete: "Delete",
                    more: "More",
                    open: "Open",
                },
                deleteWarning:
                    "All photos, sets and LoRA of this persona will be deleted. This cannot be undone.",
                activeTasks:
                    "Tasks are running for this persona. Wait for them to finish or cancel them on the “Tasks” page.",
                feedback: {
                    created: "Persona “{name}” created",
                    deleted: "Persona deleted",
                },
            },
            modelSettings: {
                name: "My model settings",
                subtitle:
                    "Your values for each enabled model: your generations and captions use them. Settings locked by the administrator cannot be changed.",
                empty: "No enabled models — SUPERADMIN enables them on the “Base models” page",
                model: "Model",
            },
            aiModels: {
                aboutModel: "About the model",
                name: "Base models",
                subtitle:
                    "Which neural networks are available on the platform. Disabled models are hidden from admins and use no resources.",
                primary: "Primary",
                auxiliary: "Auxiliary",
                tabs: {
                    all: "All",
                },
                engine: {
                    title: "Generation engine",
                    online: "ComfyUI connected",
                    offline: "ComfyUI is not responding",
                    version: "version {version}",
                    device: "device {device}",
                    memory: "memory {free} of {total} GB free",
                    queue: "queue: {running} running, {pending} waiting",
                    offlineHint:
                        "Start ComfyUI Desktop (instance “ai”) and check the address {url}. Generation is unavailable until it responds.",
                    checked: "checked {time}",
                },
                trainer: {
                    title: "LoRA training",
                    online: "AI-Toolkit connected",
                    offline: "AI-Toolkit is not responding",
                    jobs: "trainings: {running} running, {queued} waiting",
                    folder: "results: {folder}",
                    offlineHint:
                        "Start AI-Toolkit (./run_mac.zsh in the ai-toolkit folder) and check the address {url}. LoRA training is unavailable until it responds.",
                },
                params: {
                    title: "Settings",
                    defaultsHint:
                        "Default values for all admins. Lock — admins cannot change it (they get this value). Reset — return the original value from code.",
                    mineHint:
                        "Your values for this model — your generations use them. Settings locked by the administrator cannot be changed.",
                    empty: "No settings — the model is not connected to ComfyUI yet",
                    onlyFor: "Only for: {actions}",
                    lorasTitle: "Style LoRAs",
                    lorasHint:
                        "Ready-made LoRAs for this model: style, realism. Strength 0 — off; several can be on at once. Text-to-image only.",
                    trainingTitle: "LoRA training",
                    trainingHint:
                        "How a persona LoRA is trained in AI-Toolkit. Shared by all weight versions; only used for training — they do not affect generation.",
                    range: "from {min} to {max}",
                    on: "On",
                    off: "Off",
                    lock: "Lock for admins",
                    unlock: "Unlock for admins",
                    lockedBadge: "Locked",
                    changed: "Changed",
                    registryValue: "Original: {value}",
                    resetRegistry: "Reset to original",
                    resetDefault: "Reset to default",
                    defaultInvalid:
                        "The saved value {value} is out of range — the original is used",
                    lockedMine: "Locked by the administrator — {value} is used",
                    mineKept:
                        "Your value {value} will come back if the setting is unlocked",
                    mineInvalid:
                        "Your value {value} is out of range — {fallback} is used",
                    differs: "Differs from the default ({value})",
                    notDownloaded: "not downloaded",
                    weightsNotDownloaded:
                        "This weights version is not downloaded in ComfyUI — generation with it will be refused until the files are downloaded",
                    notConnectedNote:
                        "The model is not connected to ComfyUI yet — values can be set in advance and will apply once it is connected",
                    openSettings: "Open model settings",
                    filesMissing:
                        "Required files are not downloaded in ComfyUI — cannot be enabled",
                    save: "Save",
                    discard: "Discard changes",
                    saved: "Settings saved",
                    conflict:
                        "Settings were changed in another window — fresh data loaded, check and save again",
                    unsaved: "There are unsaved changes",
                    configure: "Configure",
                    runChanged:
                        "Changes apply to this run only. Save them to make them your settings next time too.",
                    runChangedCount: "changed: {count}",
                    runMine:
                        "These are your saved settings. Reset to go back to the standard ones.",
                    resetAll: "Reset to standard",
                    saveMine: "Save as mine",
                },
                loras: {
                    title: "LoRA",
                    hint: "LoRA for generation on this model — shared by all admins. They fit every model of the family ({family}). The file goes into the ComfyUI LoRA folder on the GPU machine, here is its description.",
                    add: "Add LoRA",
                    edit: "Edit LoRA",
                    empty: "No LoRA yet",
                    strength: "strength {value}",
                    noFile: "File not in ComfyUI",
                    noFileHint:
                        "Put the file into the ComfyUI LoRA folder on the GPU machine — the mark disappears by itself. Until then this LoRA can't be picked for generation.",
                    unchecked:
                        "ComfyUI is not responding — file presence not checked",
                    source: "Source",
                    copied: "Copied: {word}",
                    delete: "Delete",
                    deleteConfirm: "Delete LoRA “{name}”?",
                    deleteWarning:
                        "Only the description on the site is deleted — the file in ComfyUI stays.",
                    form: {
                        file: "File",
                        fileHint:
                            "Pick from ComfyUI files or type the name yourself (e.g. “krea2/style.safetensors”) — the file can be added later",
                        filesOffline:
                            "ComfyUI is not responding — the file list is unavailable, type the name yourself",
                        fileMissing:
                            "No such file in ComfyUI yet — the LoRA is saved, but can be picked for generation once the file appears",
                        added: "already added",
                        name: "Name",
                        note: "Note",
                        strength: "Default strength",
                        strengthHint:
                            "The LoRA is added to generation with it; then use the slider",
                        triggers: "Trigger words",
                        triggersHint:
                            "Words that turn the LoRA on in the prompt. There may be none",
                        trigger: "Word",
                        triggerNote: "What it means (optional)",
                        addTrigger: "Add word",
                        removeTrigger: "Remove",
                        sourceUrl: "Link it came from (optional)",
                        save: "Save",
                    },
                    feedback: {
                        created: "LoRA “{name}” added",
                        updated: "LoRA saved",
                        deleted: "LoRA deleted",
                    },
                },
                files: {
                    path: "On disk: {path}",
                },
                versions: {
                    title: "Weight versions",
                    hint: "A version has its own model files and its own default settings (steps, CFG…). All versions are stored on the site and edited here. In “Configure” the version is picked in its own block, its settings are below. A new one is easiest to add “based on” an existing one. Files are put into the ComfyUI folders on the GPU machine by hand.",
                    add: "Add version",
                    edit: "Edit",
                    copy: "Create based on it",
                    delete: "Delete",
                    deleteConfirm: "Delete version “{name}”?",
                    deleteWarning:
                        "The files in ComfyUI stay. Where this version was selected, the main one is used; its own setting values are deleted too.",
                    main: "Main",
                    mainHint:
                        "Selected by default; empty files (encoder, VAE) of other versions are taken from it",
                    makeMain: "Make main",
                    errors: {
                        mainFiles:
                            "The main version needs all files — fill in the encoder and VAE",
                        mainDelete:
                            "The main version can't be deleted — make another one main first",
                    },
                    off: "not in this version",
                    ownSettings: "Own settings: {list}",
                    noOwnSettings: "Settings — shared by the model",
                    source: "Source",
                    about: "About the version",
                    viewing: "Settings of version:",
                    saveFirst: "Save or discard this version's changes first",
                    settingsOf: "Settings of “{label}”",
                    form: {
                        from: "Take settings from…",
                        fromHint:
                            "Files, description and settings of the chosen version are filled in — you can change them",
                        none: "Don't take",
                        label: "Name",
                        description: "Description (optional)",
                        descriptionHint:
                            "Briefly: what the version is and how it differs — shown via ⓘ next to the version picker",
                        files: "Files",
                        filesHint:
                            "From the ComfyUI folders or type a name. Empty encoder or VAE — as the main “{label}”",
                        filesMain:
                            "From the ComfyUI folders or type a name. The main version needs all files",
                        more: "Encoder and VAE",
                        slot: {
                            model: "Model",
                            clip: "Text encoder",
                            vae: "VAE",
                        },
                        required: "required",
                        slotFallback: "Empty — {file}",
                        filesOffline:
                            "ComfyUI is not responding — the file list is unavailable, type the name",
                        fileMissing:
                            "There is no such file in ComfyUI yet — the version is saved, but it can be picked once the file appears",
                        settings: "Version settings",
                        settingsHint:
                            "Default value and limits for this version; a setting that is off is hidden and unused. LoRA training is shared by the model and not here.",
                        enabled: "In this version",
                        default: "Default",
                        min: "From",
                        max: "To",
                        reset: "As the model",
                        notNumber: "A number is needed",
                        badRange: "“From” is greater than “To”",
                        outOfRange: "Default value is out of limits",
                        sourceUrl: "Source link (optional)",
                        save: "Save",
                    },
                    feedback: {
                        created: "Version “{name}” added",
                        updated: "Version saved",
                        deleted: "Version deleted",
                        mainSet: "The version is now main",
                    },
                },
                page: {
                    tabs: {
                        general: "General",
                        versions: "Weight versions",
                        loras: "LoRA",
                    },
                    configure: "Configure",
                    enabled: "Model enabled",
                    disabled: "Model disabled",
                    notFound: "Model not found",
                    back: "Back to base models",
                },
                settings: {
                    weights: {
                        label: "Weights version",
                        hint: "Which model files ComfyUI loads: compressed (GGUF, INT8) use less memory and suit Mac; full (BF16) or FP8 are more accurate, for NVIDIA GPUs. Only a downloaded version can be chosen — the site checks the files in ComfyUI. If ComfyUI is not responding it cannot be checked: then any version can be chosen, and generation is refused if the files are missing. Locked for admins by default: if admins use different versions, ComfyUI reloads the model between their tasks (tens of seconds or minutes each time).",
                    },
                    steps: {
                        label: "Steps",
                        hint: "How many times the model refines the image. More — more detail but slower (time grows almost proportionally). Fast models (Turbo, Klein, Fibo Turbo) usually use 4–16 — more does not help and can overcook the image; full models (Z-Image base) — 25–50.",
                    },
                    cfg: {
                        label: "CFG",
                        hint: "How strictly the model follows the prompt. 1 — the prompt is a hint, the negative prompt is ignored. Above 1 — stricter and the negative prompt works, but generation takes twice as long. Fast (distilled) models are trained at 1: higher usually spoils the image. Full models — usually 3–5.",
                    },
                    guidance: {
                        label: "Guidance",
                        hint: "Used by FLUX models instead of CFG: how strongly the image follows the prompt, with no slowdown (unlike CFG). Higher — closer to the prompt but more contrast and “plastic”; lower — more natural but may drift from the description. FLUX.2 authors recommend 4.",
                    },
                    sampler: {
                        label: "Sampler",
                        hint: "How the model removes noise step by step. Best is the one the model authors recommend (the default). euler — simple and predictable; res_multistep — for Z-Image; dpmpp_2m — a common choice for full models; “ancestral” and “sde” variants add randomness.",
                    },
                    scheduler: {
                        label: "Noise schedule",
                        hint: "How the steps are spread: whether the model spends more effort on overall composition or on fine detail. simple suits most new models; karras and beta shift effort to details. Change together with the sampler if you know why.",
                    },
                    shift: {
                        label: "Shift",
                        hint: "Balance between composition and detail for flow-based models (Z-Image). Higher — more effort on overall shape (better composition and large sizes, may soften details); lower — more attention to small things. Default 3.",
                    },
                    referenceMegapixels: {
                        label: "Reference photo size",
                        hint: "How many megapixels to scale the persona photo to before editing (“Augment”). The result size depends on it too. 1 MP — what the model was trained on and what a LoRA set needs; more — more detail but slower and more memory; less — faster but facial features get lost.",
                    },
                    upsampler: {
                        label: "Prompt upsampler",
                        hint: "Before generation a language model expands your short prompt into a detailed scene description (for Klein in “Augment” it also looks at the reference photos). The model understands the idea better, but generation takes longer: the text is written first. For FLUX 3 Klein it is a separate Qwen3.5-9B model — it needs ≈10 GB more memory (a 24 GB Mac swaps) and qwen3.5_9b_flux3_prompt_upsampler_int8_convrot.safetensors in ComfyUI (models/text_encoders), cannot be enabled without it. For MOSS Image the upsampler is its own text encoder: no extra memory or files, and the ComfyUI template keeps it on.",
                    },
                    fastLora: {
                        label: "Fast mode",
                        hint: "Built-in speed-up LoRA: an image in fewer steps (MOSS Image — 8 instead of 25–50, several times faster). While it is on, “Steps” and “CFG” from the settings do not apply — the values the LoRA was trained for are used (MOSS — 8 steps and CFG 1), so the negative prompt does not work. Quality is a bit lower than the full mode; the LoRA is a community work in progress. Works in text-to-image only. Requires the LoRA file in ComfyUI (models/loras) — cannot be enabled without it.",
                    },
                    loraAmateurSnapshot: {
                        label: "LoRA “Amateur snapshot”",
                        hint: "A casual phone-snapshot style: natural light, simple framing, no gloss or studio look (amateursnapshot, AI-Toolkit, rank 32). Strength: 0 — off, 0.5–0.8 — noticeable, 1 — full (may fight the prompt). Text-to-image only. Requires amateursnapshot_moss.safetensors in ComfyUI (models/loras).",
                    },
                    loraRealisticCandid: {
                        label: "LoRA “Realistic candid”",
                        hint: "Photorealism and candid, unposed shots: skin, light, small imperfections (a merge of moss_style_v1 and nicegirls_v2_moss, rank 64). Strength: 0 — off, 0.4–0.7 is usually enough; lower both when combined with “Amateur snapshot”. Text-to-image only. Requires moss_realistic_candid_lora.safetensors in ComfyUI (models/loras).",
                    },
                    loraIvdaria: {
                        label: "Character LoRA “ivdaria”",
                        hint: "The look of the fictional character ivdaria (own LoRA trained in AI-Toolkit on Krea 2). Strength: 0 — off, 1–1.5 — the character's face (the original workflow uses 1.5); higher may damage the image. Text-to-image only. Requires ivdaria_krea2_final.safetensors in ComfyUI (models/loras).",
                    },
                    loraRealisticSnapshotKrea: {
                        label: "LoRA “Realistic snapshot”",
                        hint: "A lifelike realistic snapshot style for Krea 2 (RealisticSnapshotKrea2 V2): natural light, skin, no gloss. Strength: 0 — off, 0.5–0.7 is usually enough (the original workflow uses 0.6); lower it with the character LoRA if the face drifts. Text-to-image only. Requires RealisticSnapshotKrea2V2.safetensors in ComfyUI (models/loras).",
                    },
                    maxTokens: {
                        label: "Text length",
                        hint: "Maximum length of the caption or prompt the model writes (in tokens, ≈ ¾ of a word). 256 is enough for a detailed caption; more — longer and slower, the text may start repeating.",
                    },
                    numBeams: {
                        label: "Search beams",
                        hint: "How many text variants the model keeps at once while choosing the best. More — neater wording but slower and more memory. 3 is a good balance; 1 is fastest.",
                    },
                    doSample: {
                        label: "Randomness",
                        hint: "Off — the same photo always gives the same text (handy for training captions). On — the text differs a little every time, livelier but may make more mistakes.",
                    },
                    trainSteps: {
                        label: "Training steps",
                        hint: "How many times the model looks at the photos and adjusts the LoRA. Too few — the persona doesn't look alike; too many — overfitting: same pose, background and a plastic look everywhere. Rule of thumb — about 100 steps per photo (20 photos → 2000). The best step is still chosen from the test photo grid.",
                    },
                    trainLearningRate: {
                        label: "Learning rate (lr)",
                        hint: "How much the LoRA changes per step. Higher — learns faster but is easier to break (artifacts, burnt colors); lower — gentler but needs more steps. Usually 0.0001 for a persona. With the prodigy optimizer set 1 — it picks the rate itself.",
                    },
                    trainRank: {
                        label: "Rank (LoRA capacity)",
                        hint: "How much detail the LoRA can remember. Higher — more precise features, but a bigger file and easier to overfit; lower — lighter and generalizes better. For a persona's face — 16–32.",
                    },
                    trainAlpha: {
                        label: "Alpha",
                        hint: "Training strength relative to Rank. Usually equal to Rank; below Rank — gentler training (like a lower learning rate).",
                    },
                    trainResolution: {
                        label: "Training resolution",
                        hint: "What size the dataset photos are scaled to (no cropping — grouped by aspect ratio). 1024 — more detail but much slower and more memory; 768 — a good balance for Mac; several sizes — the LoRA copes better with different generation sizes, but slower.",
                    },
                    trainBatch: {
                        label: "Photos per step",
                        hint: "How many photos the model sees per step. More — smoother training but more memory. On Mac — 1.",
                    },
                    trainOptimizer: {
                        label: "Optimizer",
                        hint: "How the LoRA is adjusted. adamw8bit — saves memory, via bitsandbytes, NVIDIA only (default); adamw — regular, more precise but more memory; adamw8 — AI-Toolkit's own 8-bit one, works on Mac too, but the current version crashes on the first checkpoint save — don't pick it; prodigy — picks the rate itself (set lr to 1).",
                    },
                    trainFocus: {
                        label: "Training focus",
                        hint: "What to learn harder: “content” — who is in the photo, face shape; “style” — style and fine details (color, texture); “balanced” — equally. For a persona usually balanced or content.",
                    },
                    trainCaptionDropout: {
                        label: "Caption dropout",
                        hint: "Share of steps where the photo's caption is hidden (0.05 = 5%). This way the LoRA recognizes the persona without exact prompt words. 0 — always with caption.",
                    },
                    trainSaveEvery: {
                        label: "Checkpoint every … steps",
                        hint: "How often to save an intermediate LoRA. The best step is picked from these — already alike but not yet overfitted. More often — more choice but more files.",
                    },
                    trainSamples: {
                        label: "Test photos",
                        hint: "Whether to make test photos from the check prompts. They are made at every checkpoint (from the step in “Check from step”) and at the final step — the best checkpoint is picked from them in the grid. Each photo takes minutes on Mac. Off — checkpoints only, you pick blindly.",
                    },
                    trainSampleStart: {
                        label: "Check from step",
                        hint: "From which step to make test photos at checkpoints. Early in training the persona does not look alike yet — photos there only waste time. Checkpoints before this step are still saved (it is fast), just without photos. Above the step count — photos only at the final step.",
                    },
                    trainQuantize: {
                        label: "Compress model (8-bit)",
                        hint: "The base model is kept in 8 bits during training — about half the memory, almost no quality loss. Required on Mac and cards up to 24 GB. Admins cannot change it by default.",
                    },
                    trainLowVram: {
                        label: "Memory saving",
                        hint: "Parts of the model stay in regular memory and are loaded when needed — fits into less memory but trains slower. On a 24 GB Mac — on; on cards from 48 GB it can be off. Admins cannot change it by default.",
                    },
                    trainCacheText: {
                        label: "Cache captions",
                        hint: "Captions are run through the text encoder once, up front, and it is unloaded from video memory — frees several GB, trains faster. No reason to turn it off; without it Krea 2 does not fit on cards up to 24 GB and training nearly stalls.",
                    },
                },
                weights: {
                    title: "Weights versions",
                    current: "In use now",
                    downloaded: "Downloaded",
                    notDownloaded: "Not downloaded",
                    unknown: "Not checked — ComfyUI is not responding",
                    noFiles:
                        "Files are not described yet — the model is not connected",
                    autoDownload: "Downloads itself on first run",
                },
                status: {
                    connected: "Connected",
                    connectedHint: "Has a ComfyUI workflow — ready to run",
                    notConnected: "Not connected",
                    notConnectedHint:
                        "Description only — it can't be run yet. You can enable it in advance: it will appear in the dialogs once connected (docs/connect-model.md).",
                    capabilityNotConnected: "Not connected for this action yet",
                },
                capability: {
                    TEXT_TO_IMAGE: "Text to image",
                    IMAGE_EDIT: "Image editing",
                    LORA_TRAINING: "LoRA training",
                    IMAGE_TO_VIDEO: "Image to video",
                    CAPTION: "Captions",
                    UPSCALE: "Upscale",
                    DETAIL: "Face & hands fix",
                    SEGMENT: "Masks",
                    POSE: "Pose",
                    BG_REMOVE: "Background removal",
                    FACE: "Faces",
                    TTS: "Text to speech",
                    LIPSYNC: "Lip sync",
                    PROMPT_HELPER: "Prompt helper",
                },
                enabled: "Enabled",
                disabled: "Disabled",
                defaultFor: "Default for: {capabilities}",
                defaults: {
                    title: "Defaults",
                    hint: "Which model is preselected for each action. Only enabled models are listed.",
                    none: "Not selected",
                    noModels: "No enabled models",
                },
                feedback: {
                    enabled: "Model enabled",
                    disabled: "Model disabled",
                    defaultSet: "Default model saved",
                    defaultCleared: "Default model cleared",
                },
            },
            admins: {
                name: "Administrators",
                status: {
                    all: "All",
                    active: "Active",
                    blocked: "Blocked",
                },
                filter: {
                    status: "Status",
                    sortBy: "Sort by",
                    createdAt: "Registration date",
                    lastLoginAt: "Login date",
                    lastSeenAt: "Last activity",
                },
                empty: "No administrators yet",
                noteLabel: "Note",
                notePlaceholder: "Role, responsibilities...",
                lastSeen: "Online {time}",
                lastLogin: "Login {time}",
                joined: "Joined {time}",
                noSessions: "No active sessions",
                deleteWarning:
                    "All of this administrator's personas ({count}) will be deleted too — photos, sets and LoRA — and their tasks stopped. This cannot be undone.",
                deleteWarningEmpty: "This cannot be undone.",
                personas: "Personas ({count})",
                actions: {
                    block: "Block",
                    unblock: "Unblock",
                    delete: "Delete",
                    sessions: "Sessions",
                    updateNote: "Save note",
                    addNote: "Add note",
                    deleteSession: "End session",
                    deleteAllSessions: "End all sessions",
                },
                feedback: {
                    blocked: "Administrator blocked",
                    unblocked: "Block removed",
                    deleted: "Administrator deleted",
                    noteUpdated: "Note updated",
                    sessionDeleted: "Session ended",
                    allSessionsDeleted: "All sessions ended",
                },
                sessions: {
                    title: "Sessions",
                    empty: "No active sessions",
                    deleteAll: "End all",
                },
            },
            users: {
                name: "Users",
                status: {
                    all: "All",
                    active: "Active",
                    noactive: "Inactive",
                    blocked: "Blocked",
                },
                filter: {
                    status: "Status",
                    sortBy: "Sort by",
                    createdAt: "Registration date",
                    lastLoginAt: "Login date",
                    lastSeenAt: "Last activity",
                },
                empty: "No users yet",
                noteLabel: "Note",
                notePlaceholder: "Notes about user...",
                lastSeen: "Online {time}",
                lastLogin: "Login {time}",
                joined: "Joined {time}",
                noSessions: "No active sessions",
                actions: {
                    block: "Block",
                    activate: "Activate",
                    delete: "Delete",
                    updateNote: "Save note",
                    addNote: "Add note",
                    deleteSession: "End session",
                    deleteAllSessions: "End all sessions",
                },
                feedback: {
                    blocked: "User blocked",
                    activated: "User activated",
                    deleted: "User deleted",
                    noteUpdated: "Note updated",
                    sessionDeleted: "Session ended",
                    allSessionsDeleted: "All sessions ended",
                },
                sessions: {
                    title: "Sessions",
                    empty: "No active sessions",
                    deleteAll: "End all",
                },
            },
            invitation: {
                name: "Invitations",
                register: {
                    title: "Create your account",
                    feedback: {
                        success: "Account created. You can now log in.",
                        expired: "This invitation link has expired.",
                        revoked: "This invitation link has been revoked.",
                    },
                },
                actions: {
                    create: "Create invitation",
                    delete: "Delete",
                    revoke: "Revoke",
                    unrevoke: "Restore",
                    resend: "Resend",
                    updateNote: "Save note",
                    addNote: "Add note",
                },
                status: {
                    all: "All",
                    active: "Active",
                    expired: "Expired",
                    revoked: "Revoked",
                },
                linkCopied: "Link copied",
                linkLabel: "Invitation link",
                noteLabel: "Note",
                notePlaceholder: "E.g. who and why",
                expiresAt: "Expires in {time}",
                expiredAt: "Expired {time}",
                revokedAt: "Revoked {time}",
                empty: "No invitations yet",
                form: {
                    title: "New invitation",
                    email: "Administrator email",
                    note: "Note",
                },
                feedback: {
                    created: "Invitation sent to {email}",
                    deleted: "Invitation deleted",
                    revoked: "Invitation revoked",
                    resent: "Invitation resent to {email}",
                    noteUpdated: "Note updated",
                    alreadyExists:
                        "An invitation for this email already exists",
                    adminAlreadyExists:
                        "An administrator with this email already exists",
                    alreadyRevoked: "Invitation is already revoked",
                    notRevoked: "Invitation is not revoked",
                    isRevoked: "Invitation is revoked and cannot be resent",
                    unrevoked: "Invitation restored",
                },
            },
            login: {
                name: "Login",
                feedback: {
                    success: {
                        loginSuccess: "Login successful!",
                    },
                },
            },
            forgotPassword: {
                changePassword: {
                    name: "Change Password",
                    feedback: {
                        success: {
                            changeSuccess: "Password changed successfully!",
                        },
                        errors: {
                            timeout:
                                "Reset link expired! Please request a new one",
                            notFound: "Invalid link! Please request a new one",
                        },
                    },
                },
                name: "Forgot password?",
                login: "Back to login",
                feedback: {
                    errors: {
                        alreadySent:
                            "Reset email already sent. Valid for: {time}",
                    },
                    success: "Reset email sent. Valid for: {time}",
                },
            },
        },
        activate: {
            feedback: {
                success: {
                    accountActivate: "Account successfully activated.",
                },
                errors: {
                    notValid: "Invalid link!",
                    expired: "Link has expired",
                },
            },
        },
        forgotPassword: {
            changePassword: {
                name: "Change Password",
                feedback: {
                    success: {
                        changeSuccess: "Password changed successfully!",
                    },
                    errors: {
                        timeout: "Reset link expired! Please request a new one",
                        notFound: "Invalid link! Please request a new one",
                    },
                },
            },
            name: "Forgot password?",
            login: "Back to login",
            feedback: {
                errors: {
                    alreadySent: "Reset email already sent. Valid for: {time}",
                },
                success: "Reset email sent. Valid for: {time}",
            },
        },
        profile: {
            name: "My Account",
            settings: {
                name: "Settings",
                groups: {
                    account: "Account",
                    other: "Other",
                },
                profile: {
                    name: "Profile",
                },
                password: {
                    name: "Password",
                    subtitle: "Email confirmation required",
                },
                sessions: {
                    name: "Sessions",
                },
            },
        },
        notFound: {
            name: "404",
        },
    },
    api: {
        ERR_NETWORK: "No network connection. Try again later.",
        FALLBACK_ERR: "Oops! Something went wrong, try again later",
        FORBIDDEN: "Access denied",
        UNAUTHORIZED: "You are not authorized! Please log in",
        NOT_FOUND: "Error 404",
        ABORT_ERROR: "Request aborted",
        auth: "Authentication error. Reload page or log in again",
    },
    feedback: {
        empty: {
            title: "Nothing here yet",
        },
        error: {
            network: {
                title: "Oops!",
                subtitle: "No network connection.",
                reload: "Reload",
            },
            fallback: {
                title: "Oops!",
                subtitle: "Something went wrong",
                reload: "Reload",
            },
            resetToken: {
                title: "Oops!",
                subtitle: "Something went wrong",
            },
            activate: {
                title: "Oops!",
                subtitle: "Something went wrong",
                reload: "Resend email",
            },
            forbidden: {
                title: "Oops!",
                subtitle: "Access denied",
                reload: "Reload",
            },
            auth: {
                title: "Oops!",
                subtitle: "Authentication failed",
                reload: "Retry request",
            },
            unauthorized: {
                title: "Oops!",
                subtitle: "You are not authorized",
                reload: "Retry request",
            },
        },
    },
    features: {
        theme: {
            name: "Theme",
        },
        language: {
            name: "Language",
        },
        logout: {
            name: "Log out",
            error: "Failed to log out. Try again later",
            success: "Successfully logged out",
        },
        logoutErr: {
            name: "Reset session",
            error: "Failed to reset session. Try again later",
            success: "Session reset successfully",
        },
        activate: {
            name: "Send email",
            error: {
                alreadySend: "Activation email already sent. Valid for: {time}",
                alreadyActive: "User is already activated",
                blocked: "Your account has been blocked.",
            },
            success: {
                sendSuccess: "Activation email sent. Valid for: {time}",
            },
        },
        changePassword: {
            success: "Password changed successfully! Please log in again",
            blocked: "Password change blocked. Try again in: {time}",
            step1: "Enter passwords",
            step2: "Confirm via email",
            hint: "Code sent to {email}. Valid for: {time}",
            cancel: "Cancel",
            changeCooldown: "Next password change request available in: {time}",
            resend: {
                name: "Resend",
                cooldown: "Resend in: {time}",
                limit: "Resend attempts exceeded",
            },
            code: {
                invalid: "Invalid code. Attempts left: {count}",
                blocked:
                    "Invalid code. Password change blocked. Try again in: {time}",
            },
        },
        avatar: {
            change: "Change",
            upload: "Upload",
            delete: "Delete",
        },
    },
    mail: {
        resetPassword: {
            title: "Password Reset",
            text: "Password Reset",
            button: "Reset Password",
            expires: "Link valid for: {time}",
        },
        activate: {
            title: "Account Activation",
            text: "Account Activation",
            button: "Activate Account",
            expires: "Link valid for: {time}",
        },
        changePassword: {
            subject: "Password Change",
            title: "Confirm Password Change",
            description: "Enter this code to confirm password change:",
            expires: "Code valid for: {time}",
            ignore: "If you did not request a password change, ignore this email.",
        },
        adminInvitation: {
            subject: "Admin Invitation",
            title: "You've been invited to become an administrator",
            description:
                "Click the button below to accept the invitation and create your account:",
            button: "Accept Invitation",
            expires: "Link valid for: {time}",
            ignore: "If you did not expect this invitation, please ignore this email.",
        },
    },
    components: {
        sessionList: {
            currentSession: "Current session",
            otherSessions: "Other sessions · {count}",
            thisDevice: "This device",
            revokeSession: "Revoke session",
            revokeSuccess: "Session revoked successfully",
            empty: "No active sessions found",
        },
        confirmDialog: {
            title: "Confirm action",
        },
    },
    tasks: {
        type: {
            GENERATE_DATASET_IMAGES: "Photo generation",
            TRAIN_LORA: "LoRA training",
            DESCRIBE_DATASET_IMAGES: "Photo description",
            DEMO: "Test task",
        },
        status: {
            QUEUED: "Queued",
            RUNNING: "Running",
            SUCCEEDED: "Done",
            FAILED: "Failed",
            CANCELLED: "Cancelled",
            INTERRUPTED: "Interrupted",
        },
        stage: {
            checking: "Checking the model and engine",
            generating: "Photo {current} of {total}",
            generatingStep: "Photo {current} of {total} · step {step}/{steps}",
            describing: "Photo {current} of {total} · describing",
            engineWaiting:
                "ComfyUI is not responding · waiting, checking by itself",
            resuming: "Resuming after a server restart",
            preparing: "Preparing",
            step: "Step {current} of {total}",
            trainingUpload:
                "Uploading the set to AI-Toolkit: {current} of {total}",
            trainingQueued: "Waiting in the AI-Toolkit queue",
            trainingStarting: "AI-Toolkit is preparing: {info}",
            training: "Step {step} of {total}",
            trainingSpeed: "Step {step} of {total} · {speed}",
            trainingResuming:
                "Resuming training from the last checkpoint (was at step {step})",
            trainingStopping:
                "Stopping — AI-Toolkit is saving the last checkpoint",
            trainerWaiting:
                "AI-Toolkit is not responding · waiting, checking by itself; when it is back, training continues from the last checkpoint",
        },
        settingsChange: {
            item: "{label}: was {was}, now {now}",
            on: "on",
            off: "off",
        },
        error: {
            engineRestarted:
                "ComfyUI was restarted while working and the job was lost twice — retry the generation",
            engineOffline:
                "ComfyUI is not responding — start it and retry the task",
            engineOfflineStart:
                "ComfyUI is not responding — start it and press again",
            nodeMissingStart:
                "ComfyUI does not have the “{node}” node installed — this model needs it. Install it and restart ComfyUI",
            someFailed:
                "Not every photo worked — each has its reason; “Resume” retries only those",
            loraMissing:
                "ComfyUI has no file for a picked LoRA — which one is shown under the error icon. Put the file into the LoRA folder on the GPU machine and press “Continue”",
            nodeMissing:
                "ComfyUI is missing a node this model needs — which one is shown under the error icon. Install it and restart ComfyUI",
            workflowRejected:
                "ComfyUI rejected the job (a model file is missing or a value does not fit) — details under the error icon",
            modelUnavailable:
                "The model is unavailable: disabled or not connected to ComfyUI",
            settingsChanged:
                "Cannot repeat: the model settings have changed — {changes}. Start again from the form — “Configure” shows the current values",
            filesMissing:
                "Setting “{setting}” needs files that are not in ComfyUI — download them or turn the setting off",
            weightsMissing:
                "Weights version “{weights}” is not downloaded in ComfyUI — download the files or pick another version on the model page",
            datasetGone: "The set was deleted — generation stopped",
            datasetFull:
                "The set is full — generation stopped, finished photos were kept",
            noImages: "ComfyUI finished but returned no image",
            referenceGone:
                "A reference photo was deleted — “Augment” stopped, finished photos are kept",
            noText: "ComfyUI finished but returned no description text",
            nothingToDescribe:
                "Nothing to describe: all selected photos already have a caption",
            notSkippable: "This task cannot be changed item by item",
            nothingToRetry:
                "Nothing to retry: all photos are done or cancelled",
            interrupted:
                "The task was interrupted: its worker stopped mid-way. You can resume or retry it.",
            crashLoop:
                "The task lost its worker several times in a row (the process crashed on it) — stopped. Fix the cause (details under the error icon) and press “Resume”.",
            notResumable: "This task cannot be resumed",
            unknownType: "Unknown task type",
            invalidParams: "Invalid task parameters",
            queueUnavailable:
                "The task queue is unavailable (Redis). Try again later.",
            failed: "The task could not be completed",
            demoFail: "Test error: the demo failed halfway, as requested",
            notActive: "The task has already finished",
            notRetryable: "This task cannot be retried",
            trainerOfflineStart:
                "AI-Toolkit is not responding — start it (./run_mac.zsh) and press again",
            trainerOffline:
                "AI-Toolkit has not responded for too long — training stopped on our side; if it is running again, check the job in its UI",
            trainingModelGone: "The LoRA was deleted — training cancelled",
            trainingNoImages:
                "No photos left in the set (they were deleted) — nothing to train on",
            trainingNotConnected:
                "LoRA training is not connected for this base model",
            trainingFailed:
                "Training failed in AI-Toolkit — the reason and its log tail are under the error icon; finished checkpoints are kept",
            trainingLost:
                "The training job disappeared from AI-Toolkit (deleted there) — the version is marked as failed",
        },
        notify: {
            SUCCEEDED: "“{type}” — done",
            FAILED: "“{type}” — failed",
            INTERRUPTED: "“{type}” — interrupted",
            open: "Open",
            details: "Details",
            show: "Show",
            generated: "{count} photos",
            described: "captioned {count}",
            trained: "version v{version}",
        },
    },
    common: {
        cancel: "Cancel",
        update: "Update",
        delete: "Delete",
        deleteAll: "Delete all",
        confirm: "Confirm",
        refresh: "Refresh",
        search: "Search",
        filters: "Filters",
        resetFilters: "Reset filters",
        sortNewest: "Newest first",
        sortOldest: "Oldest first",
        sidebar: {
            collapse: "Collapse menu",
            expand: "Expand menu",
        },
        errorData: {
            button: "Error details",
            title: "Error details",
            copy: "Copy",
            copied: "Copied",
        },
    },
    uploader: {
        openQueue: "Open upload queue",
        uploading: "Uploading…",
        cancelAll: "Cancel all ({count})",
        queueTitle: "Queue ({count})",
        errorsCount: "{count} errors",
        clear: "clear",
        cancel: "Cancel",
        statusWaiting: "Waiting",
        statusDone: "Done",
        statusError: "Error",
        statusCancelled: "Cancelled",
        summaryUploading: "Uploading {active} of {total}",
        summaryDone: "Done · {done}",
        summaryPartial: "{done} of {total} · {errors} errors",
        summaryProgress: "~{progress}% · {waiting} left in queue",
        summaryOpenHint: "click to open",
    },
    video: {
        uploader: {
            trigger: "Upload video",
            drawerTitle: "Video upload",
            dropActive: "Drop to upload",
            dropIdle: "Drag video here or click",
            multipleFiles: "multiple files",
            uploadSuccess: "{name} uploaded",
        },
        control: {
            add: "Add",
            delete: "Delete",
            deleteConfirm: "Delete video?",
            deleteSuccess: "Video deleted",
            deleteAll: "Delete all",
            deleteAllConfirm: "Delete all videos?",
        },
    },
    image: {
        uploader: {
            trigger: "Upload image",
            drawerTitle: "Image upload",
            dropActive: "Drop to upload",
            dropIdle: "Drag image here or click",
            multipleFiles: "multiple files",
            uploadSuccess: "{name} uploaded",
        },
        control: {
            add: "Add",
            delete: "Delete",
            deleteConfirm: "Delete image?",
            deleteSuccess: "Image deleted",
            deleteAll: "Delete all",
            deleteAllConfirm: "Delete all images?",
        },
    },
};

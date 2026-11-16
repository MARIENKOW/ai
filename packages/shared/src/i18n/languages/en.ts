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
    DATASET_MAX_IMAGES,
    DATASET_IMAGE_MIN_SIDE,
    DATASET_IMAGE_CONFIG,
} from "../../form/constants";
import { formatBytes } from "../../utils";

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
        dataset: {
            reserveLocked: "The reserve cannot be renamed or deleted",
            sameDataset: "The photos are already in this set",
            full: `A set can hold up to ${DATASET_MAX_IMAGES} photos`,
            caption: {
                max: `maximum ${DATASET_CAPTION_MAX_LENGTH} characters`,
            },
        },
        appearance: {
            textMax: `maximum ${APPEARANCE_TEXT_MAX} characters`,
            ageMin: `at least ${APPEARANCE_AGE_MIN} years`,
            ageMax: `at most ${APPEARANCE_AGE_MAX} years`,
        },
        personaModel: {
            triggerWord: {
                invalid: "latin letters, digits and “_”, 3 to 32 characters, starting with a letter",
            },
            baseModel: {
                unavailable: "Base model is not available",
                mismatch: "This base model does not fit the selected purpose",
                locked: "The model has already been trained — the base model cannot be changed",
            },
            dataset: {
                notFound: "Photo set not found",
            },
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
            placeholder: "Generation will appear here soon",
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
            personas: {
                name: "Personas",
                empty: "No personas yet",
                emptyHint: "A persona is a character: appearance, photo sets and models.",
                createFirst: "Create the first one",
                datasets: "Sets: {count}",
                models: "Models: {count}",
                copy: "copy",
                owner: "Admin: {email}",
                noNote: "No note",
                photos: {
                    reserve: {
                        name: "Reserve",
                        hint: "Photos “for later”: not used for training. Drag extra photos here from a set, or from here into the right set.",
                        emptyTitle: "Reserve is empty",
                        emptyHint: "Drag photos here from a set — they will be kept and not used for training.",
                    },
                    move: {
                        to: "Move to…",
                        toReserve: "To reserve",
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
                        sublabel: "JPG, PNG, WebP, AVIF, TIFF, HEIC · from {min} px · up to {size}",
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
                        conflict: "The set was changed in another window — data refreshed",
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
                        marksHint: "Tattoos, moles, piercings — in English, e.g. small tattoo on left wrist",
                        style: "Default style",
                        styleHint: "Clothes, makeup — in English, e.g. minimal makeup, casual style",
                        extra: "Extra",
                        customPrompt: "Custom description",
                        customPromptHint: "If filled in, it is used instead of the automatic one",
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
                    previewEmpty: "Fill in at least one field — the description will appear here",
                    copied: "Description copied",
                    save: "Save passport",
                    saved: "Passport saved",
                },
                modelsTab: {
                    title: "Models",
                    create: "New model",
                    edit: "Edit model",
                    empty: {
                        title: "No models yet",
                        hint: "A model is your persona's LoRA for a specific base model. It is trained on a photo set.",
                        create: "Create the first one",
                    },
                    purpose: {
                        label: "Purpose",
                        PHOTO: "Photo",
                        VIDEO: "Video",
                    },
                    form: {
                        name: "Name",
                        note: "Note",
                        baseModel: "Base model",
                        baseModelHint:
                            "After the first training the base model cannot be changed: a LoRA works only with its own model.",
                        dataset: "Photo set",
                        triggerWord: "Trigger word",
                        triggerWordHint:
                            "A rare word the model links the appearance to. Put it in a prompt to get the persona. Leave empty and we will make one.",
                        regenerate: "Regenerate",
                        noDatasets: "This persona has no photo sets yet. Create a set and upload photos first.",
                        openPhotos: "Open “Photos”",
                        noBaseModels: {
                            PHOTO: "No base models for photo training. Ask a SUPERADMIN to enable one in “Base models”.",
                            VIDEO: "No base models for video yet. They will be added to the registry later.",
                        },
                        openRegistry: "Open “Base models”",
                        save: "Save",
                    },
                    card: {
                        unavailable: "unavailable",
                        unavailableHint:
                            "The base model was disabled or does not run on this hardware",
                        noDataset: "The set was deleted — choose another one",
                        photos: "{name} · {count} photos",
                        ready: "Ready for training",
                        notReady: {
                            dataset: "Select a photo set",
                            photos: "Fewer than {min} photos in the set",
                            base: "Base model unavailable",
                        },
                        train: "Train",
                        copyTrigger: "Copy",
                        copied: "Copied",
                        trainSoon: "Training arrives in the next stage",
                    },
                    deleteWarning: "The model will be deleted. The photo set stays.",
                    feedback: {
                        created: "Model “{name}” created",
                        updated: "Model saved",
                        deleted: "Model deleted",
                    },
                },
                page: {
                    tabs: {
                        overview: "Overview",
                        photos: "Photos",
                        models: "Models",
                    },
                    notFound: "Persona not found or you have no access to it",
                    backToList: "Back to personas",
                    avatar: "Avatar",
                    avatarHint: "Persona cover in the list. Square, cropped to the center.",
                    details: "Details",
                    summary: "Summary",
                    createdAt: "Created",
                    updatedAt: "Updated",
                    save: "Save",
                    saved: "Changes saved",
                    conflict:
                        "The persona was changed in another window or by another administrator. Load fresh data and try again.",
                    reload: "Load fresh data",
                    soon: "This section is coming soon",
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
                    "All photos, sets and models of this persona will be deleted. This cannot be undone.",
                feedback: {
                    created: "Persona “{name}” created",
                    deleted: "Persona deleted",
                },
            },
            aiModels: {
                name: "Base models",
                subtitle:
                    "Which neural networks are available on the platform. Disabled models are hidden from admins and use no resources.",
                primary: "Primary",
                auxiliary: "Auxiliary",
                hardware: {
                    title: "This hardware",
                    mac: "Mac",
                    nvidia: "NVIDIA",
                    macHint:
                        "Light models work, heavy ones are experimental or unavailable. Full mode runs on NVIDIA.",
                    nvidiaHint: "Full mode: all models and training are available.",
                },
                status: {
                    ok: "Works",
                    experimental: "Experimental",
                    unsupported: "Not supported",
                    unsupportedHint: "Will not run on this hardware",
                },
                speed: {
                    fast: "fast",
                    medium: "medium",
                    slow: "slow",
                },
                resources: {
                    vram: "≈{value} GB memory",
                    disk: "≈{value} GB on disk",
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
                license: "License: {license}",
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
                    "All of this administrator's personas ({count}) will be deleted too — photos, sets and models. This cannot be undone.",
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

import { NavGroup } from "@/components/layout/navigation/types";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import HomeIcon from "@mui/icons-material/Home";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import PeopleIcon from "@mui/icons-material/People";
import HubOutlinedIcon from "@mui/icons-material/HubOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import { TasksNavIcon } from "@/components/task/TasksNavIcon";
import { AdminDto } from "@myorg/shared/dto";

export const NAV_GROUPS: (role: AdminDto["role"]) => NavGroup[] = (role) => [
    {
        items: [
            {
                label: "pages.admin.name",
                href: FULL_PATH_ROUTE.admin.path,
                activeLink: {
                    strict: [FULL_PATH_ROUTE.admin.path],
                },
                icon: <HomeIcon />,
            },
            {
                label: "pages.admin.personas.name",
                href: FULL_PATH_ROUTE.admin.personas.path,
                activeLink: {
                    safe: [FULL_PATH_ROUTE.admin.personas.path],
                },
                icon: <GroupsOutlinedIcon />,
            },
            {
                label: "pages.admin.tasks.name",
                href: FULL_PATH_ROUTE.admin.tasks.path,
                activeLink: {
                    safe: [FULL_PATH_ROUTE.admin.tasks.path],
                },
                // Иконка со счётчиком задач в работе
                icon: <TasksNavIcon />,
            },
        ],
    },
    ...(role === "SUPERADMIN"
        ? [
              {
                  items: [
                      {
                          label: "pages.admin.aiModels.name",
                          href: FULL_PATH_ROUTE.admin.aiModels.path,
                          activeLink: {
                              safe: [FULL_PATH_ROUTE.admin.aiModels.path],
                          },
                          icon: <HubOutlinedIcon />,
                      },
                      {
                          label: "pages.admin.admins.name",
                          href: FULL_PATH_ROUTE.admin.admins.path,
                          activeLink: {
                              safe: [FULL_PATH_ROUTE.admin.admins.path],
                          },
                          icon: <PeopleIcon />,
                      },
                      {
                          label: "pages.admin.invitation.name",
                          href: FULL_PATH_ROUTE.admin.invitations.path,
                          activeLink: {
                              safe: [FULL_PATH_ROUTE.admin.invitations.path],
                          },
                          icon: <MailOutlineIcon />,
                      },
                  ],
              } satisfies NavGroup,
          ]
        : []),
];

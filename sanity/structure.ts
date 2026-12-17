import type { StructureResolver } from "sanity/structure";
import {
  HiOutlineHome,
  HiOutlineBell,
  HiOutlineBookOpen,
  HiOutlineSun,
  HiOutlineShoppingBag,
  HiOutlineUserGroup,
} from "react-icons/hi";

// Plain-language, grouped navigation for non-technical editors. Automatic
// records (book pages) are left out: nobody should open those by hand.
export const structure: StructureResolver = (S) =>
  S.list()
    .title("Belt of Truth Admin")
    .items([
      S.listItem()
        .title("Notifications")
        .icon(HiOutlineBell)
        .child(
          S.documentTypeList("notice")
            .title("Notifications")
            .defaultOrdering([{ field: "publishedAt", direction: "desc" }])
        ),
      S.listItem()
        .title("Daily Devotions")
        .icon(HiOutlineSun)
        .child(
          S.documentTypeList("devotion")
            .title("Daily Devotions")
            .defaultOrdering([{ field: "date", direction: "desc" }])
        ),
      S.listItem()
        .title("Team")
        .icon(HiOutlineUserGroup)
        .child(S.documentTypeList("teamMember").title("Team")),
      S.divider(),
      S.listItem()
        .title("Website Content")
        .icon(HiOutlineHome)
        .child(
          S.list()
            .title("Website Content")
            .items([
              S.listItem()
                .title("Site Settings")
                .child(S.document().schemaType("siteSettings").documentId("siteSettings")),
              S.divider(),
              S.documentTypeListItem("focusArea").title("Focus Areas"),
              S.documentTypeListItem("program").title("Programs"),
              S.documentTypeListItem("freeResource").title("Free Resources"),
              S.documentTypeListItem("coreValue").title("Core Values"),
              S.documentTypeListItem("testimony").title("Stories"),
            ])
        ),
      S.listItem()
        .title("Books")
        .icon(HiOutlineBookOpen)
        .child(S.documentTypeList("book").title("Books")),
      S.listItem()
        .title("Shop Products")
        .icon(HiOutlineShoppingBag)
        .child(S.documentTypeList("product").title("Shop Products")),
      S.listItem()
        .title("People & Payments")
        .icon(HiOutlineUserGroup)
        .child(
          S.list()
            .title("People & Payments")
            .items([
              S.documentTypeListItem("order").title("Orders & Donations"),
              S.documentTypeListItem("contactSubmission").title("Join / Volunteer Inquiries"),
              S.documentTypeListItem("ebookAccess").title("Ebook Reader Access"),
              S.documentTypeListItem("donation").title("Old payments (before the rebuild)"),
            ])
        ),
    ]);

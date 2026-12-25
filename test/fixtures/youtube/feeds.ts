const entry = ({
  id,
  title,
  published,
  link = `https://www.youtube.com/watch?v=${id}`,
}: {
  id: string;
  title: string;
  published: string;
  link?: string;
}) => `
 <entry>
  <id>yt:video:${id}</id>
  <yt:videoId>${id}</yt:videoId>
  <yt:channelId>UCpigWxuLqYqz0fGZnLJXilg</yt:channelId>
  <title>${title}</title>
  <link rel="alternate" href="${link}"/>
  <published>${published}</published>
  <updated>${published}</updated>
  <media:group>
   <media:title>${title}</media:title>
   <media:thumbnail url="https://i1.ytimg.com/vi/${id}/hqdefault.jpg" width="480" height="360"/>
   <media:description></media:description>
  </media:group>
 </entry>`;

const feed = (
  title: string,
  entries: Array<string>,
) => `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
 <title>${title}</title>${entries.join("")}
</feed>`;

/** Channel uploads feed, newest first, as YouTube returns it. */
export const channelFeedXml = feed("Delphineleblancyoga", [
  entry({
    id: "XZJDsJWrWmI",
    title:
      "Hatha yoga 11120206 - entre force  et détente - between strength and relaxation ",
    published: "2026-12-11T10:53:13+00:00",
  }),
  entry({
    id: "QIb3xGZDH-Y",
    title: "Hatha yoga 🧘‍♀️ 04122026 - douce force intérieure ",
    published: "2026-12-04T18:00:00+00:00",
  }),
  entry({
    id: "shortClip01",
    title: "Halloween yoga #shorts",
    published: "2026-12-02T09:00:00+00:00",
    link: "https://www.youtube.com/shorts/shortClip01",
  }),
  entry({
    id: "jAUz6-UCYak",
    title: "Yoga vinyasa 01122026 - on s&#39;envole &amp; respire - we fly",
    published: "2026-12-01T23:30:00+00:00",
  }),
]);

/** Short practices playlist feed, in playlist order (not by date). */
export const shortPracticesFeedXml = feed("delphineleblancYogaShortPractices", [
  entry({
    id: "Ha5i6OoZ-tc",
    title: "Yoga mini routine",
    published: "2022-02-18T08:00:00+00:00",
  }),
  entry({
    id: "FMd7gsiAzRM",
    title: "Yoga séance du matin",
    published: "2025-01-17T08:00:00+00:00",
  }),
]);

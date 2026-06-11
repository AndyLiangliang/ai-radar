import layout from '../styles/layout.module.css';

export function Footer() {
  return (
    <footer className={layout.footer}>
      <p className={layout.footerLine}>AI Radar — 个人学习项目，非商业产品。</p>
      <p className={layout.footerLine}>
        数据来自 HN Algolia、OSS Insight、Lobsters 公开接口，与各平台无隶属关系。
      </p>
      <p className={layout.footerLine}>
        约每 20 分钟更新（服务端缓存 TTL 1200 秒）· 如有侵权或违规请联系：待补充邮箱
      </p>
    </footer>
  );
}

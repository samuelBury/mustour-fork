import styles from "./index.module.css";

const LabelBlock = ({
  children,
  label,
}: {
  children?: React.ReactNode;
  label: string;
}) => {
  return (
    <div className={styles.container}>
      <div className={styles.label}>{label} :</div>
      {children && <div className={styles.content}>{children}</div>}
    </div>
  );
};

export default LabelBlock;

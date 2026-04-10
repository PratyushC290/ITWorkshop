import './Loader.css';

const Loader = ({ size = 'md', text = '' }) => {
  return (
    <div className={`loader-wrapper loader-${size}`}>
      <div className="loader-spinner">
        <div className="spinner-ring"></div>
        <div className="spinner-ring"></div>
        <div className="spinner-ring"></div>
        <span className="spinner-emoji">🍕</span>
      </div>
      {text && <p className="loader-text">{text}</p>}
    </div>
  );
};

export default Loader;

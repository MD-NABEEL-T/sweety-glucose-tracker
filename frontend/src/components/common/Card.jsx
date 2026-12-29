const Card = ({ children, className = '', padding = 'p-5 sm:p-7' }) => (
  <div
    className={`rounded-3xl border border-[#141619]/10 bg-white shadow-card ${padding} ${className}`}
  >
    {children}
  </div>
);

export default Card;

import sealImg from '../assets/images/calauan-seal.png';
import bangonImg from '../assets/images/bangon-calauan.png';

export function Logos() {
  return (
    <span className="logos">
      <img className="seal" alt="Sagisag ng Bayan ng Calauan" src={sealImg} />
      <img alt="Bangon Calauan 2032" src={bangonImg} />
    </span>
  );
}
